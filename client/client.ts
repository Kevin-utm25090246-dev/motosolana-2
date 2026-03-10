import * as web3 from "@solana/web3.js";
import * as anchor from "@coral-xyz/anchor";
import { PublicKey } from '@solana/web3.js';
import * as anchor from "@coral-xyz/anchor";
import type { SolanaAutohub } from "../target/types/solana_autohub";

// Configure the client to use the local cluster
anchor.setProvider(anchor.AnchorProvider.env());

const program = anchor.workspace.SolanaAutohub as anchor.Program<SolanaAutohub>;


// Configuración básica
const programId = new PublicKey("TuProgramIDAqui...");

/**
 * Función para borrar una pieza desde la web
 * @param {string} partId - Ejemplo: "PIEZA-X"
 */
async function apiEliminarPieza(partId) {
  const provider = anchor.getProvider();
  const program = anchor.workspace.SolanaAutohub;

  // Calculamos la PDA (dirección) de la pieza
  const [partPda] = PublicKey.findProgramAddressSync(
    [
      Buffer.from("part"),
      provider.wallet.publicKey.toBuffer(),
      Buffer.from(partId)
    ],
    program.programId
  );

  try {
    const tx = await program.methods
      .deletePart(partId) // ¡Importante pasar el ID!
      .accounts({
        partAccount: partPda,
        seller: provider.wallet.publicKey,
      })
      .rpc();
    
    console.log("Transacción exitosa:", tx);
    alert("Pieza borrada y SOL recuperado.");
  } catch (err) {
    console.error("Error al borrar:", err);
    alert("No se pudo borrar. ¿Eres el dueño de esta pieza?");
  }
}