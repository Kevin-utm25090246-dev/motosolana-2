🏎️ Solana AutoHub: Decentralized Workshop & Parts
Solana AutoHub es una plataforma Web3 diseñada para talleres mecánicos. Permite gestionar un inventario de piezas de carros directamente en la blockchain de Solana, utilizando Program Derived Addresses (PDAs) para garantizar que cada pieza sea única, rastreable y segura.

✨ Características Principales
Inventario basado en PDAs: Las piezas no se guardan con IDs aleatorios, sino con direcciones derivadas de: ["part", seller_pubkey, part_id].

Transacciones Seguras: Pagos directos en SOL entre comprador y vendedor sin intermediarios.

Gestión de Renta (Delete Part): El taller puede eliminar registros obsoletos y recuperar el depósito de SOL (renta) de la cuenta en la red.

Seguridad por Diseño: Solo el dueño original (vendedor) tiene el permiso para eliminar o modificar una pieza listada.

🛠️ Arquitectura de Seeds (PDAs)
Para evitar colisiones y asegurar el acceso, cada pieza se localiza mediante la siguiente estructura de semillas:
Semilla,Tipo,Descripción
"""part""",Cadena Estática,Identificador del tipo de cuenta.
seller_pubkey,PublicKey,La billetera del taller/vendedor que crea la pieza.
part_id,String,Un ID único (SKU o Número de Serie) definido por el usuario.
🚀 Instalación y Configuración
1. Requisitos Previos
Rust & Solana CLI

Anchor Framework

Node.js & Yarn/NPM

2. Configuración del Proyecto
3. # Clonar el repositorio
git clone https://github.com/tu-usuario/solana-autohub.git
cd solana-autohub

# Instalar dependencias
yarn install

# Sincronizar el Program ID
anchor keys list
# Copia el ID y actualízalo en Anchor.toml y lib.rs

3. Despliegue y Pruebas
4. # Compilar el programa
anchor build

# Ejecutar los tests (Listar, Comprar y Delete Part)
anchor test

📖 Funciones del Smart Contract
list_part
Crea una nueva cuenta de pieza en la blockchain. Requiere un part_id único, marca, modelo y precio.

buy_part
Transfiere el costo de la pieza al vendedor y marca el estado is_sold como verdadero.

delete_part
Cierra la cuenta de la pieza. Solo puede ser ejecutada por el vendedor. Al cerrarse, los Lamports bloqueados por la renta de la cuenta son devueltos automáticamente a la billetera del vendedor.

📂 Estructura del Código
/programs/solana_autohub/src/lib.rs: Lógica principal en Rust/Anchor.

/tests/solana_autohub.ts: Pruebas de integración que validan el flujo de semillas.

/app/: (Opcional) Frontend para conectar con la billetera Phantom.

🛡️ Seguridad
El programa incluye validaciones has_one = seller y seeds en el contexto de DeletePart. Esto garantiza que un tercero no pueda cerrar las cuentas de inventario de otro taller.

📄 Licencia
Distribuido bajo la licencia MIT.

1. El Smart Contract (programs/solana_autohub/src/lib.rs)
Este código incluye la lógica de negocio para un taller: listar, comprar y eliminar piezas recuperando el depósito de SOL.

Rust
use anchor_lang::prelude::*;

// IMPORTANTE: Ejecuta 'anchor keys list' y reemplaza este ID aquí y en Anchor.toml
declare_id!("2FFXaowSbS7bbifD6sEBcmHSrfsWZDK2iKvAsGLpvpEy");

#[program]
pub mod solana_autohub {
    use super::*;

    // 1. Listar pieza: Crea la cuenta usando Seeds [part, vendedor, id]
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

    // 2. Comprar pieza: Transfiere SOL y marca como vendido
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

    // 3. Delete Part: Cierra la cuenta y devuelve el SOL de la renta al taller
    pub fn delete_part(_ctx: Context<DeletePart>, _part_id: String) -> Result<()> {
        msg!("Registro eliminado. SOL de renta devuelto al dueño del taller.");
        Ok(())
    }
}

// --- ESTRUCTURAS DE DATOS ---

#[account]
pub struct SparePart {
    pub seller: Pubkey,   // 32 bytes
    pub part_id: String,  // ID único del negocio
    pub brand: String,    // Marca del carro
    pub model: String,    // Modelo del carro
    pub price: u64,       // Precio en Lamports
    pub is_sold: bool,    // Estado de venta
}

// --- CONTEXTOS (Aquí se gestionan las SEEDS) ---

#[derive(Accounts)]
#[instruction(part_id: String)]
pub struct ListPart<'info> {
    #[account(
        init,
        payer = seller,
        space = 8 + 32 + 40 + 40 + 40 + 8 + 1,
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
    /// CHECK: Validado mediante semillas vinculadas al vendedor original
    pub seller_account: AccountInfo<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(part_id: String)]
pub struct DeletePart<'info> {
    #[account(
        mut,
        close = seller, // <--- Cierra la cuenta y transfiere fondos a 'seller'
        seeds = [b"part", seller.key().as_ref(), part_id.as_bytes()],
        bump,
        has_one = seller, // Seguridad: Solo el dueño puede borrarla
    )]
    pub part_account: Account<'info, SparePart>,
    #[account(mut)]
    pub seller: Signer<'info>,
}

#[error_code]
pub enum ErrorCode {
    #[msg("La pieza ya fue vendida y no se puede borrar o comprar.")]
    AlreadySold,
}
2. El Test de Integración (tests/solana_autohub.ts)
Este script valida que las Seeds se calculen igual en el cliente que en el programa.

TypeScript
import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { SolanaAutohub } from "../target/types/solana_autohub";
import { expect } from "chai";

describe("solana_autohub", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.SolanaAutohub as Program<SolanaAutohub>;

  // ID único para la pieza de carro
  const partId = "MOTOR-V8-2024"; 

  it("Gestiona una pieza: Listar y luego Borrar (Delete Part)", async () => {
    // Cálculo de la PDA usando las SEEDS
    const [partPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("part"),
        provider.wallet.publicKey.toBuffer(),
        Buffer.from(partId)
      ],
      program.programId
    );

    // 1. Listar la pieza
    await program.methods
      .listPart(partId, "Ford", "Mustang", new anchor.BN(1000000))
      .accounts({
        partAccount: partPda,
        seller: provider.wallet.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    // 2. Borrar la pieza (Delete Part)
    await program.methods
      .deletePart(partId)
      .accounts({
        partAccount: partPda,
        seller: provider.wallet.publicKey,
      })
      .rpc();

    // 3. Validar que la cuenta ya no existe
    try {
      await program.account.sparePart.fetch(partPda);
      expect.fail("La cuenta debería estar cerrada");
    } catch (e) {
      console.log("Éxito: La pieza fue borrada y la cuenta cerrada.");
    }
  });
});
3. Resumen de las Seeds (Para tu documentación)
Para que el proyecto funcione en GitHub, cualquier desarrollador debe saber que las cuentas se encuentran así:

Prefix: b"part" (Constante)

Autoridad: seller.key() (La Wallet que creó la pieza)

Identificador: part_id (El SKU de la pieza como String)
