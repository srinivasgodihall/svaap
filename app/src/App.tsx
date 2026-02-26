import { useMemo, useState } from "react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";

import {
  initializeVault,
  deposit,
  withdraw,
  fetchVaultState,
} from "./vaultClient";

export default function App() {
  const { connection } = useConnection();
  const wallet = useWallet();

  const [status, setStatus] = useState<string>("");
  const [depositSol, setDepositSol] = useState<string>("0.1");
  const [withdrawSol, setWithdrawSol] = useState<string>("0.1");

  const [vaultExists, setVaultExists] = useState<boolean>(false);
  const [vaultBalanceLamports, setVaultBalanceLamports] = useState<number>(0);
  const [vaultSolLamports, setVaultSolLamports] = useState<number>(0);
  const [vaultPda, setVaultPda] = useState<string>("");
  const [vaultSolPda, setVaultSolPda] = useState<string>("");

  const owner = wallet.publicKey;

  const canUse = useMemo(() => {
    return !!wallet.connected && !!owner && !!wallet.signTransaction;
  }, [wallet.connected, owner, wallet.signTransaction]);

  async function refresh() {
    if (!owner) return;
    setStatus("Refreshing...");
    try {
      const s = await fetchVaultState(connection, wallet as any, owner);
      setVaultExists(s.vaultExists);
      setVaultBalanceLamports(s.vaultBalanceLamports);
      setVaultSolLamports(s.vaultSolLamports);
      setVaultPda(s.vaultPda.toBase58());
      setVaultSolPda(s.vaultSolPda.toBase58());
      setStatus("Refreshed");
    } catch (e: any) {
      setStatus(`Refresh failed: ${e?.message ?? e}`);
    }
  }

  async function onInitialize() {
    if (!canUse || !owner) return;
    setStatus("Initializing...");
    try {
      await initializeVault(connection, wallet as any, owner);
      setStatus("Initialize success");
      await refresh();
    } catch (e: any) {
      setStatus(`Initialize failed: ${e?.message ?? e}`);
    }
  }

  async function onDeposit() {
    if (!canUse || !owner) return;
    setStatus("Depositing...");
    try {
      const lamports = Math.floor(Number(depositSol) * LAMPORTS_PER_SOL);
      await deposit(connection, wallet as any, owner, lamports);
      setStatus("Deposit success");
      await refresh();
    } catch (e: any) {
      setStatus(`Deposit failed: ${e?.message ?? e}`);
    }
  }

  async function onWithdraw() {
    if (!canUse || !owner) return;
    setStatus("Withdrawing...");
    try {
      const lamports = Math.floor(Number(withdrawSol) * LAMPORTS_PER_SOL);
      await withdraw(connection, wallet as any, owner, lamports);
      setStatus("Withdraw success");
      await refresh();
    } catch (e: any) {
      setStatus(`Withdraw failed: ${e?.message ?? e}`);
    }
  }

  return (
    <div style={{ padding: 24, maxWidth: 720 }}>
      <h1>Solana Vault App</h1>
      <WalletMultiButton />

      <div style={{ marginTop: 16 }}>
        <button onClick={refresh} disabled={!owner}>
          Refresh
        </button>{" "}
        <button onClick={onInitialize} disabled={!canUse}>
          Initialize Vault
        </button>
      </div>

      <div style={{ marginTop: 16 }}>
        <h3>Deposit</h3>
        <input
          value={depositSol}
          onChange={(e) => setDepositSol(e.target.value)}
          style={{ width: 120 }}
        />{" "}
        SOL{" "}
        <button onClick={onDeposit} disabled={!canUse || !vaultExists}>
          Deposit
        </button>
        {!vaultExists && (
          <div style={{ marginTop: 8 }}>
            (Initialize first to create your vault PDAs)
          </div>
        )}
      </div>

      <div style={{ marginTop: 16 }}>
        <h3>Withdraw</h3>
        <input
          value={withdrawSol}
          onChange={(e) => setWithdrawSol(e.target.value)}
          style={{ width: 120 }}
        />{" "}
        SOL{" "}
        <button onClick={onWithdraw} disabled={!canUse || !vaultExists}>
          Withdraw
        </button>
      </div>

      <div style={{ marginTop: 16 }}>
        <h3>Status</h3>
        <div>{status}</div>
      </div>

      <div style={{ marginTop: 16 }}>
        <h3>Vault State</h3>
        <div>Vault initialized: {String(vaultExists)}</div>
        <div>Vault PDA: {vaultPda || "-"}</div>
        <div>Vault SOL PDA: {vaultSolPda || "-"}</div>
        <div>Stored balance (SOL): {(vaultBalanceLamports / LAMPORTS_PER_SOL).toFixed(9)}</div>
        <div>Vault SOL account (SOL): {(vaultSolLamports / LAMPORTS_PER_SOL).toFixed(9)}</div>
      </div>
    </div>
  );
}