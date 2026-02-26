# Solana Vault App (Devnet)

PDA-based SOL vault built using Solana + Anchor.

This project demonstrates secure SOL custody using:
- Program Derived Addresses (PDAs)
- CPI transfers via `system_program`
- PDA signer authorization (`invoke_signed`)
- Anchor account constraints
- TypeScript tests
- React + Phantom frontend integration

---

## 🚀 Features

- Per-user vault using deterministic PDAs
- Secure SOL deposit into program-controlled account
- Secure SOL withdrawal using PDA signer seeds
- Ledger separation from SOL custody account
- Strict account validation (`seeds`, `has_one`, `bump`)
- Localnet tests + Devnet deployment
- Frontend wallet interaction

---

## 🧠 Architecture

For each user wallet `U`, two PDAs are derived:

### 1️⃣ Vault Metadata PDA (Program-Owned)

Seeds: ["vault-sol", user_pubkey]


- Owner: System Program
- Space: 0
- Holds actual SOL (lamports)

Withdrawals require PDA signing via `invoke_signed`.

---

## 📁 Project Structure

svaap/
├── programs/
│ └── svaap/
│ └── src/lib.rs
│
├── tests/
│ └── svaap.ts
│
├── app/
│ ├── src/
│ │ ├── idl/
│ │ ├── vaultClient.ts
│ │ └── App.tsx
│
├── Anchor.toml
├── Cargo.toml
├── package.json
├── tsconfig.json


---

## 🛠 Setup

### 1️⃣ Install Dependencies

From root: yarn


Frontend:
cd app
yarn


---

### 2️⃣ Configure Solana Devnet

solana config set --url https://api.devnet.solana.com

solana airdrop 2


---

## 🏗 Build Program

anchor build


---

## 🧪 Run Tests (devnet)
anchor test --provider.cluster devnet


---

## 🚀 Deploy to Devnet
anchor deploy --provider.cluster devnet


---

## 🌐 Run Frontend

Copy IDL to frontend:

mkdir -p app/src/idl
cp target/idl/svaap.json app/src/idl/svaap.json


Start frontend:
cd app
yarn dev


Open:
http://localhost:5173


Connect Phantom (Devnet) and:
- Initialize Vault
- Deposit SOL
- Withdraw SOL
- Refresh state

---

## 🔐 Security Design

- Per-user vault isolation via PDA seeds
- `has_one = owner` constraint
- Strict seed validation for all accounts
- SOL custody separated from metadata
- Withdrawals require correct PDA signer seeds

---

## ⚠️ Devnet Only

Configured for Devnet testing.
Mainnet deployment requires production wallet management and security audit.

---

## 📜 License

MIT