import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Svaap } from "../target/types/svaap";
import {
  SystemProgram,
  LAMPORTS_PER_SOL,
  PublicKey,
  Keypair,
  Transaction,
} from "@solana/web3.js";
import { assert } from "chai";

describe("svaap vault", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Svaap as Program<Svaap>;

  const ownerKp = Keypair.generate();
  const owner = ownerKp.publicKey;

  const [vaultPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("vault"), owner.toBuffer()],
    program.programId
  );

  const [vaultSolPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("vault-sol"), owner.toBuffer()],
    program.programId
  );

  it("initialize -> deposit -> withdraw", async () => {
    // ✅ Fund new user from provider wallet (reliable on localnet)
    const tx = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: provider.wallet.publicKey,
        toPubkey: owner,
        lamports: 2 * LAMPORTS_PER_SOL,
      })
    );

    await provider.sendAndConfirm(tx);

    // 1️⃣ Initialize
    await program.methods
      .initialize()
      .accounts({
        owner,
        vault: vaultPda,
        vaultSol: vaultSolPda,
        systemProgram: SystemProgram.programId,
        rent: anchor.web3.SYSVAR_RENT_PUBKEY,
      } as any)
      .signers([ownerKp])
      .rpc();

    // 2️⃣ Deposit 0.1 SOL
    const depositAmount = new anchor.BN(0.5 * LAMPORTS_PER_SOL);

    await program.methods
      .deposit(depositAmount)
      .accounts({
        owner,
        vault: vaultPda,
        vaultSol: vaultSolPda,
        systemProgram: SystemProgram.programId,
      } as any)
      .signers([ownerKp])
      .rpc();

    let vault = await program.account.vault.fetch(vaultPda);

    assert.equal(vault.owner.toBase58(), owner.toBase58());
    assert.equal(vault.balance.toString(), depositAmount.toString());

    const vaultSolLamports1 =
      await provider.connection.getBalance(vaultSolPda);

    assert.isAtLeast(vaultSolLamports1, depositAmount.toNumber());

    // 3️⃣ Withdraw 0.1 SOL
    const withdrawAmount = new anchor.BN(0.1 * LAMPORTS_PER_SOL);

    await program.methods
      .withdraw(withdrawAmount)
      .accounts({
        owner,
        vault: vaultPda,
        vaultSol: vaultSolPda,
        systemProgram: SystemProgram.programId,
      } as any)
      .signers([ownerKp])
      .rpc();

    vault = await program.account.vault.fetch(vaultPda);

    const expected = depositAmount.sub(withdrawAmount);
    assert.equal(vault.balance.toString(), expected.toString());

    const vaultSolLamports2 =
      await provider.connection.getBalance(vaultSolPda);

    assert.isBelow(vaultSolLamports2, vaultSolLamports1);
  });
});