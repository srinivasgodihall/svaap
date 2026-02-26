import { AnchorProvider, BN, Program } from "@coral-xyz/anchor";
import type { Idl } from "@coral-xyz/anchor";
import { Connection, PublicKey, SystemProgram } from "@solana/web3.js";
import idlJson from "./idl/svaap.json";
import { Buffer } from "buffer";

export const PROGRAM_ID = new PublicKey(
  // must match your on-chain program id
  "4TP1AUZowHwJ3q6cEg12nbKUMqrm9SG9MPo4HjDV6WPN"
);

const idl = idlJson as Idl;

export function getPdas(owner: PublicKey) {
  const [vaultPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("vault"), owner.toBuffer()],
    PROGRAM_ID
  );

  const [vaultSolPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("vault-sol"), owner.toBuffer()],
    PROGRAM_ID
  );

  return { vaultPda, vaultSolPda };
}

export function getProgram(connection: Connection, wallet: any) {
  const anchorWallet = {
    publicKey: wallet.publicKey,
    signTransaction: wallet.signTransaction,
    signAllTransactions: wallet.signAllTransactions,
  };

  const provider = new AnchorProvider(connection, anchorWallet as any, {
    commitment: "confirmed",
  });

  return new Program(idl, provider);
}

export async function initializeVault(
  connection: Connection,
  wallet: any,
  owner: PublicKey
) {
  const program = getProgram(connection, wallet);
  const { vaultPda, vaultSolPda } = getPdas(owner);

  await program.methods
    .initialize()
    .accounts({
      owner,
      vault: vaultPda,
      vaultSol: vaultSolPda,
      systemProgram: SystemProgram.programId,
      rent: new PublicKey("SysvarRent111111111111111111111111111111111"),
    })
    .rpc();

  return { vaultPda, vaultSolPda };
}

export async function deposit(
  connection: Connection,
  wallet: any,
  owner: PublicKey,
  lamports: number
) {
  const program = getProgram(connection, wallet);
  const { vaultPda, vaultSolPda } = getPdas(owner);

  await program.methods
    .deposit(new BN(lamports))
    .accounts({
      owner,
      vault: vaultPda,
      vaultSol: vaultSolPda,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
}

export async function withdraw(
  connection: Connection,
  wallet: any,
  owner: PublicKey,
  lamports: number
) {
  const program = getProgram(connection, wallet);
  const { vaultPda, vaultSolPda } = getPdas(owner);

  await program.methods
    .withdraw(new BN(lamports))
    .accounts({
      owner,
      vault: vaultPda,
      vaultSol: vaultSolPda,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
}

export async function fetchVaultState(connection: Connection, wallet: any, owner: PublicKey) {
  const program = getProgram(connection, wallet);
  const { vaultPda, vaultSolPda } = getPdas(owner);

  let vaultBalanceLamports = 0;
  let vaultExists = false;

  try {
    const vault: any = await program.account.vault.fetch(vaultPda);
    vaultBalanceLamports = Number(vault.balance);
    vaultExists = true;
  } catch {
    vaultExists = false;
  }

  const vaultSolLamports = await connection.getBalance(vaultSolPda).catch(() => 0);

  return { vaultPda, vaultSolPda, vaultExists, vaultBalanceLamports, vaultSolLamports };
}