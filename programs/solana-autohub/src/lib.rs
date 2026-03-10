use anchor_lang::prelude::*;

// 1. REEMPLAZA ESTO con el ID de 'anchor keys list'
declare_id!("2FFXaowSbS7bbifD6sEBcmHSrfsWZDK2iKvAsGLpvpEy");

#[program]
pub mod solana_autohub {
    use super::*;

    pub fn list_part(ctx: Context<ListPart>, part_id: String, brand: String, model: String, price: u64) -> Result<()> {
        let part = &mut ctx.accounts.part_account;
        part.seller = ctx.accounts.seller.key();
        part.part_id = part_id;
        part.brand = brand;
        part.model = model;
        part.price = price;
        part.is_sold = false;
        Ok(())
    }

    pub fn buy_part(ctx: Context<BuyPart>, _part_id: String) -> Result<()> {
        let part = &mut ctx.accounts.part_account;
        if part.is_sold {
            return err!(ErrorCode::AlreadySold);
        }

        let ix = anchor_lang::solana_program::system_instruction::transfer(
            &ctx.accounts.buyer.key(),
            &part.seller,
            part.price,
        );
        
        anchor_lang::solana_program::program::invoke(
            &ix,
            &[
                ctx.accounts.buyer.to_account_info(),
                ctx.accounts.seller_account.to_account_info(),
            ],
        )?;

        part.is_sold = true;
        Ok(())
    }

    pub fn delete_part(_ctx: Context<DeletePart>, _part_id: String) -> Result<()> {
        msg!("Pieza eliminada.");
        Ok(())
    }
}

#[account]
pub struct SparePart {
    pub seller: Pubkey,
    pub part_id: String,
    pub brand: String,
    pub model: String,
    pub price: u64,
    pub is_sold: bool,
}

#[derive(Accounts)]
#[instruction(part_id: String)]
pub struct ListPart<'info> {
    #[account(
        init,
        payer = seller,
        space = 8 + 32 + 64 + 64 + 64 + 8 + 1,
        seeds = [b"part", seller.key().as_ref(), part_id.as_bytes()],
        bump
    )]
    pub part_account: Account<'info, SparePart>,
    #[account(mut)]
    pub seller: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(part_id: String)]
pub struct BuyPart<'info> {
    #[account(
        mut,
        seeds = [b"part", seller_account.key().as_ref(), part_id.as_bytes()],
        bump,
    )]
    pub part_account: Account<'info, SparePart>,
    #[account(mut)]
    pub buyer: Signer<'info>,
    #[account(mut)]
    /// CHECK: Validado por semillas
    pub seller_account: AccountInfo<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(part_id: String)]
pub struct DeletePart<'info> {
    #[account(
        mut,
        close = seller,
        seeds = [b"part", seller.key().as_ref(), part_id.as_bytes()],
        bump,
        has_one = seller,
    )]
    pub part_account: Account<'info, SparePart>,
    #[account(mut)]
    pub seller: Signer<'info>,
}

#[error_code]
pub enum ErrorCode {
    #[msg("La pieza ya fue vendida.")]
    AlreadySold,
}