# 🟣 PURPLE Token (ERC-20)

A production-ready ERC-20 token built with **Hardhat** and **OpenZeppelin v5**.

| Property       | Value          |
|----------------|----------------|
| **Name**       | PURPLE         |
| **Symbol**     | PRPL           |
| **Decimals**   | 18             |
| **Init Supply**| 1,000,000 PRPL |

## Features

- ✅ **ERC-20 Standard** — transfer, approve, transferFrom
- 🔥 **Burnable** — holders can destroy their tokens
- 🔑 **Permit (EIP-2612)** — gasless approvals via off-chain signatures
- 👑 **Ownable** — owner-only minting of new tokens
- 🧪 **23 Tests** — full coverage across all features

## Prerequisites

- [Node.js](https://nodejs.org/) ≥ 18
- npm or yarn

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
```

## Project Structure

```
erc20-token/
├── contracts/
│   └── MyToken.sol          # PURPLE ERC-20 contract
├── scripts/
│   └── deploy.js            # Deployment script
├── test/
│   └── MyToken.test.js      # Full test suite
├── hardhat.config.js        # Hardhat configuration
├── .env.example             # Environment variables template
└── README.md
```

## Contract Architecture

```
MyToken
  ├── ERC20           — Core token standard
  ├── ERC20Burnable   — burn() and burnFrom()
  ├── ERC20Permit     — permit() (EIP-2612)
  └── Ownable         — mint() restricted to owner
```

### Key Functions

| Function | Access | Description |
|----------|--------|-------------|
| `transfer(to, amount)` | Public | Transfer tokens to another address |
| `approve(spender, amount)` | Public | Authorize a spender |
| `transferFrom(from, to, amount)` | Public | Transfer on behalf of another |
| `mint(to, amount)` | Owner | Create new tokens |
| `burn(amount)` | Public | Destroy own tokens |
| `burnFrom(account, amount)` | Public | Burn with allowance |
| `permit(owner, spender, value, deadline, v, r, s)` | Public | Gasless approval |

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

## Customization

Edit `contracts/MyToken.sol` to change:

- **Token name & symbol** — update the `ERC20("PURPLE", "PRPL")` constructor args
- **Initial supply** — change `INITIAL_SUPPLY` in `scripts/deploy.js`
- **Access control** — swap `Ownable` for `AccessControl` for role-based permissions

## Security Notes

- This contract uses audited **OpenZeppelin v5** libraries
- For production, consider a professional audit before mainnet deployment
- Use hardware wallets for deployer/owner accounts on mainnet
- Test thoroughly on testnets before going live

## License

MIT
