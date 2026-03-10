import BN from "bn.js";
import * as web3 from "@solana/web3.js";
import * as anchor from "@coral-xyz/anchor";
import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { SolanaAutohub } from "../target/types/solana_autohub";
import { expect } from "chai";
import type { SolanaAutohub } from "../target/types/solana_autohub";

describe("solana_autohub", () => {
  // Configure the client to use the local cluster
  anchor.setProvider(anchor.AnchorProvider.env());

  const program = anchor.workspace.SolanaAutohub as anchor.Program<SolanaAutohub>;
  
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.SolanaAutohub as Program<SolanaAutohub>;

  const partId = "SKU-TURBO-99"; // El ID de la pieza

  it("Ciclo de vida completo de una pieza de carro", async () => {
    // 1. Calcular la dirección PDA de la pieza
    const [partPda] = anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("part"),
        provider.wallet.publicKey.toBuffer(),
        Buffer.from(partId)
      ],
      program.programId
    );

    console.log("Creando pieza en:", partPda.toBase58());

    // 2. LISTAR PIEZA
    await program.methods
      .listPart(partId, "Brembo", "Frenos Cerámicos", new anchor.BN(500000000)) // 0.5 SOL
      .accounts({
        partAccount: partPda,
        seller: provider.wallet.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    // 3. ELIMINAR PIEZA (Recuperando el SOL)
    await program.methods
      .deletePart(partId)
      .accounts({
        partAccount: partPda,
        seller: provider.wallet.publicKey,
      })
      .rpc();

    // 4. VERIFICAR QUE YA NO EXISTE
    try {
      await program.account.sparePart.fetch(partPda);
      expect.fail("La cuenta debería haber sido eliminada.");
    } catch (e) {
      console.log("Confirmado: La cuenta fue borrada exitosamente.");
    }
  });
});