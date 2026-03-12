# 🟣 PURPLE Token (ERC-20)

A production-grade ERC-20 token built with **Hardhat** and **OpenZeppelin v5**, hardened with security best practices.

| Property       | Value          |
|----------------|----------------|
| **Name**       | PURPLE         |
| **Symbol**     | PRPL           |
| **Decimals**   | 18             |
| **Init Supply**| 1,000,000 PRPL |
| **Max Supply** | 10,000,000 PRPL |

## Features

- ✅ **ERC-20 Standard** — transfer, approve, transferFrom
- 🔥 **Burnable** — holders can destroy their tokens
- 🔑 **Permit (EIP-2612)** — gasless approvals via off-chain signatures
- 👑 **Ownable** — owner-only minting of new tokens
- 🛡️ **Supply Cap** — hard cap of 10M PRPL prevents unbounded inflation
- ⏸️ **Pausable** — owner can halt all transfers in an emergency
- 🧪 **55 Tests** — full coverage including security & attack vector tests

## Prerequisites

- [Node.js](https://nodejs.org/) ≥ 18
- npm or yarn
- [Slither](https://github.com/crytic/slither) (optional, for static analysis)

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Compile contracts
npm run compile

# 3. Run tests
npm test

# 4. Run tests with gas reporting
npm run test:gas

# 5. Run coverage report
npm run test:coverage

# 6. Run static analysis (requires Slither)
npm run audit:slither
```

## Project Structure

```
erc20-token/
├── contracts/
│   └── MyToken.sol          # PURPLE ERC-20 contract
├── scripts/
│   └── deploy.js            # Deployment script
├── test/
│   └── MyToken.test.js      # Full test suite (55 tests)
├── hardhat.config.js        # Hardhat configuration
├── slither.config.json      # Slither static analysis config
├── .env.example             # Environment variables template
└── README.md
```

## Contract Architecture

```mermaid
graph TB
    subgraph OpenZeppelin v5
        ERC20["ERC20<br/><i>Core token standard</i>"]
        Burnable["ERC20Burnable<br/><i>burn · burnFrom</i>"]
        Capped["ERC20Capped<br/><i>Hard cap: 10M PRPL</i>"]
        Pausable["ERC20Pausable<br/><i>Emergency pause/unpause</i>"]
        Permit["ERC20Permit<br/><i>Gasless approvals (EIP-2612)</i>"]
        Ownable["Ownable<br/><i>Access control</i>"]
    end

    MyToken["🟣 <b>MyToken (PRPL)</b><br/><i>Production ERC-20</i>"]

    ERC20 --> MyToken
    Burnable --> MyToken
    Capped --> MyToken
    Pausable --> MyToken
    Permit --> MyToken
    Ownable --> MyToken

    MyToken -- "_update() override" --> Internal["Enforces cap + pause<br/>in every transfer"]

    style MyToken fill:#7c3aed,stroke:#a78bfa,color:#fff
    style Internal fill:#1e1b4b,stroke:#6366f1,color:#c7d2fe
```

## Token Lifecycle Workflow

```mermaid
sequenceDiagram
    participant Deployer
    participant Contract as MyToken Contract
    participant Owner
    participant User A
    participant User B

    rect rgb(30, 27, 75)
    Note over Deployer,Contract: Deployment
    Deployer->>Contract: constructor(initialSupply)
    Contract-->>Deployer: 1M PRPL minted
    end

    rect rgb(30, 58, 38)
    Note over Owner,Contract: Minting (owner only)
    Owner->>Contract: mint(to, amount)
    Contract->>Contract: Check cap ≤ 10M
    Contract-->>User A: New tokens minted
    end

    rect rgb(55, 48, 20)
    Note over User A,User B: Transfers & Approvals
    User A->>Contract: transfer(User B, amount)
    Contract-->>User B: Tokens transferred
    User A->>Contract: approve(User B, amount)
    User B->>Contract: transferFrom(User A, User B, amount)
    end

    rect rgb(20, 50, 60)
    Note over User A,Contract: Gasless Approval (EIP-2612)
    User A->>User A: Sign permit off-chain
    User B->>Contract: permit(owner, spender, value, deadline, v, r, s)
    Contract-->>User B: Allowance set without User A gas
    end

    rect rgb(60, 20, 20)
    Note over Owner,Contract: Emergency Controls
    Owner->>Contract: pause()
    Note over Contract: All transfers halted
    Owner->>Contract: unpause()
    Note over Contract: Transfers resumed
    end

    rect rgb(50, 20, 50)
    Note over User A,Contract: Burn
    User A->>Contract: burn(amount)
    Contract->>Contract: Reduce total supply
    end
```

### Key Functions

| Function | Access | Description |
|----------|--------|-------------|
| `transfer(to, amount)` | Public | Transfer tokens to another address |
| `approve(spender, amount)` | Public | Authorize a spender |
| `transferFrom(from, to, amount)` | Public | Transfer on behalf of another |
| `mint(to, amount)` | Owner | Create new tokens (within cap) |
| `burn(amount)` | Public | Destroy own tokens |
| `burnFrom(account, amount)` | Public | Burn with allowance |
| `permit(owner, spender, value, deadline, v, r, s)` | Public | Gasless approval |
| `pause()` | Owner | Halt all token transfers |
| `unpause()` | Owner | Resume all token transfers |

## Security Features

### Supply Cap
The token has a hard cap of **10,000,000 PRPL**. Even if the owner key is compromised, an attacker cannot inflate the supply beyond this limit.

### Pausable
The owner can `pause()` all transfers in an emergency (e.g., exploit detected). This halts transfers, minting, and burning until `unpause()` is called.

### Mint Safeguards
- Minting to the zero address is explicitly rejected with a custom `MintToZeroAddress` error
- Cap enforcement prevents unbounded minting

### Test Coverage

| Category | Tests | Coverage |
|----------|-------|----------|
| Deployment | 5 | Basic sanity checks |
| Transfers | 5 | Success, failure, edge cases |
| Approvals & TransferFrom | 5 | Allowance management |
| Minting | 2 | Owner access control |
| Burning | 4 | Burn & burnFrom |
| Permit (EIP-2612) | 2 | Gasless approvals |
| Ownership | 3 | Ownership transfer & renounce |
| **Supply Cap** | **6** | **Cap enforcement, multi-mint, burn+re-mint** |
| **Pausable** | **11** | **Pause/unpause all operations, access control** |
| **Mint Safeguards** | **3** | **Zero-address, zero-amount, smallest unit** |
| **Edge Cases & Attack Vectors** | **9** | **Self-transfer, max approval, permit replay, wrong signer, post-renounce, double-spend pattern** |
| **Total** | **55** | **100% coverage** |

## Deployment

### Local (Hardhat Network)

```bash
# Start a local node
npm run node

# Deploy (in another terminal)
npm run deploy:local
```

### Sepolia Testnet

```bash
# 1. Copy and fill in your environment variables
cp .env.example .env
# Edit .env with your Sepolia RPC URL and private key

# 2. Deploy
npm run deploy:sepolia
```

> ⚠️ **Never commit your `.env` file.** Use a dedicated test wallet for testnets.

## Static Analysis

To run Slither for automated vulnerability detection:

```bash
# Install Slither (one-time)
pip3 install slither-analyzer

# Run analysis
npm run audit:slither
```

## Customization

Edit `contracts/MyToken.sol` to change:

- **Token name & symbol** — update the `ERC20("PURPLE", "PRPL")` constructor args
- **Supply cap** — change `MAX_SUPPLY` constant
- **Initial supply** — change `INITIAL_SUPPLY` in `scripts/deploy.js`
- **Access control** — swap `Ownable` for `AccessControl` for role-based permissions

## Security Notes

- This contract uses audited **OpenZeppelin v5** libraries
- 100% test coverage with attack vector testing
- For production, consider a professional audit before mainnet deployment
- Use hardware wallets for deployer/owner accounts on mainnet
- Test thoroughly on testnets before going live

## License

MIT
