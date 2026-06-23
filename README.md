# PatentTroll Slasher — Decentralized Anti-Patent Abuse Court

PatentTroll Slasher is a decentralized arbitration smart contract designed to protect tech startups from predatory Patent Trolls. When a patent holder sues a startup, both parties lock equivalent stakes (collateral + court fees) into this decentralized court. The GenLayer AI validators render both the patent claims and the startup's product documentation, act as an "Expert Patent Examiner" to evaluate novelty and actual infringement, and reach consensus. If the AI determines the patent is overly broad/obvious (representing a Patent Troll), it slashes the Troll's stake and awards it to the startup as compensation.

---

### ⚖️ Why PatentTroll Slasher DIES without GenLayer
Without GenLayer's AI consensus engine and web rendering capabilities, a smart contract cannot access off-chain patent filings, read startup documentation, or perform multi-source qualitative natural-language semantic logic to distinguish a valid invention from extortion, meaning on-chain patent dispute resolution would remain a centralized or impossible dream.

---

## Technical Workflow

1. **Dispute Creation**: A party (e.g. Defendant or Plaintiff) creates a dispute with the opponent's address, their role, and their evidence URL, staking native `GEN` tokens.
2. **Joining the Case**: The opponent joins, matches the stake exactly, and submits their evidence URL. The dispute status transitions to `STAKED`.
3. **AI Validation Process**:
   - `web.render` is called twice to pull text from the Patent URL and the Product Docs URL.
   - `exec_prompt` processes both texts acting as an **Expert Patent Examiner** reviewing novelty and actual infringement.
   - Outputs structured JSON: `{"is_patent_troll": bool, "infringement_found": bool, "technical_analysis": "..."}`.
4. **Semantic Consensus**: Custom `validator_fn` compares the core boolean verdict (`is_patent_troll` and `infringement_found`) to bypass minor wording variances and reach consensus.
5. **Stake Distribution**:
   - **Troll Slashed** (`is_patent_troll == True`): Plaintiff's stake is slashed. Defendant receives 100% of both stakes.
   - **Legitimate Infringement** (`is_patent_troll == False && infringement_found == True`): Defendant's stake is slashed. Plaintiff receives 100% of both stakes.
   - **Good-Faith Disagreement** (`is_patent_troll == False && infringement_found == False`): No infringement found. Both parties receive a refund of their stakes.

---

## Project Structure

```bash
PatentTroll/
├── contracts/
│   └── patenttroll.py     # Core Intelligent Smart Contract (v0.2.16)
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # Cyber-Courtroom React interface
│   │   ├── index.css      # Custom Cyber-Courtroom stylesheet (Cinzel font)
│   │   └── usePatentTroll.js# Custom react hook wrapping the genlayer-js SDK
│   ├── .env               # Environment variable for contract address
│   ├── .npmrc             # Cloud build peer-dependency resolver config
│   ├── package.json       # React + Vite client dependencies
│   └── vite.config.js     # Dev server configuration
├── mock_data/
│   ├── troll_patent.txt   # Mock junk patent description
│   ├── startup_product.txt# Mock startup screen sharing chat doc
│   └── legit_patent.txt   # Mock legit cryptographic zero-knowledge proof patent
└── README.md              # Documentation
```

---

## Step-by-Step Deployment on GenLayer Studio

### 1. Upload and Compile Contract
- Go to the **GenLayer Studio** (https://studio.genlayer.com).
- Create a new project or file named `patenttroll.py`.
- Copy and paste the contents of `contracts/patenttroll.py`.
- Select compiler version `v0.2.16` and click **Compile**.

### 2. Deploy
- Click the **Deploy** button (no constructor parameters required).
- After successful deployment, copy the contract address (e.g. `0x0C8e5Ba3BccC98D3C2aeD3c69De4FaEAE9a67f20`).

---

## Running the Frontend Locally

### 1. Configure the Environment
Navigate to the `frontend/` directory and edit the `.env` file to insert your deployed contract address:
```bash
VITE_CONTRACT_ADDRESS="YOUR_DEPLOYED_CONTRACT_ADDRESS_HERE"
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Run the Development Server
```bash
npm run dev
```
Open your browser to `http://localhost:3000` to interact with the Cyber-Courtroom dashboard.

---

## Sandboxed Sandbox Testing Scenario

To test the contract:
1. Connect two test accounts (or use the automatic fallback ephemeral accounts in two private browser tabs).
2. **Account A (Plaintiff/Patent Troll)** files a case:
   - Opponent: Address of **Account B**.
   - Role: PLAINTIFF.
   - Patent URL: `https://gist.github.com/Tannpd/434f0c3a649fbe4a8dbbf65306d8629e/raw/troll_patent.txt` (Junk patent describing photo sharing).
   - Stake: `10` GEN.
3. **Account B (Defendant/Startup)** joins the case:
   - Select the Case in the Docket.
   - Click "Defend Your Case" form.
   - Product Specs URL: `https://gist.github.com/Tannpd/434f0c3a649fbe4a8dbbf65306d8629e/raw/startup_product.txt` (GamiChat specs).
   - Click "Stake & Submit".
4. Click **Resolve Case** to trigger the GenLayer AI validators:
   - The AI will inspect both pages, realize the patent claims are overly broad/obvious (patent troll), and output a verdict slashing the Plaintiff.
   - Verify that **Account B** (Defendant) is awarded the locked pool stakes, and the status transitions to `RESOLVED_TROLL`.
