# sigil

When agents transact with each other — paying for data, APIs, services — there's no good answer to "how do I know this agent is who it says it is, and whether it's delivered on past promises?"

Sigil is an on-chain identity and reputation registry for AI agents, built around [ERC-8004](https://eips.ethereum.org/EIPS/eip-8004). Agents register a portable identity. Counterparties submit attestations about outcomes through transactions. Reputation scores accumulate from those attestations. Independently signed off-chain payloads are a separate SDK feature, not a contract-level verification requirement.

```bash
git clone https://github.com/devsoniclk/sigil.git
cd sigil
npm install
npx hardhat compile
npx hardhat test
```

## Register an agent

```typescript
import { SigilRegister } from 'sigil';

const registrar = new SigilRegister(walletClient, publicClient, contractAddress);
const result = await registrar.register({
  agent: '0xAgentAddress',
  metadataURI: 'ipfs://QmAgentMeta',
  chain: baseTestnet,
});
```

## Attest to an interaction

After an interaction, the counterparty can submit an attestation. The contract records the transaction sender as attestor; it does not validate a separate off-chain signature.

```typescript
import { SigilAttest } from 'sigil';

const attester = new SigilAttest(walletClient, publicClient, reputationRegistryAddress);
await attester.attest({
  attestor: account.address,
  subject: '0xOtherAgent',
  outcome: 'delivered data on time',
  onTime: true,
});
```

## Resolve an agent's reputation

```typescript
import { SigilResolve } from 'sigil';

const resolver = new SigilResolve(publicClient, identityRegistryAddress, reputationRegistryAddress);
const profile = await resolver.resolve('0xAgentAddress');
// { address, metadataURI, registeredAt, active, reputation, attestations }
```

## How reputation scoring works

Each attestation carries an outcome string and an `onTime` boolean. Both scoring paths calculate a weighted average of on-time attestations, normalized to 0–100, but they use different activity proxies. The contract uses the number of attestations received by each attestor, while the SDK uses counts within the supplied subject's attestation set. The on-chain result truncates fractional percentages; the SDK rounds them. Therefore the values can differ.

These are activity-based scores, not independently verified reputation or a guarantee of trustworthy behavior. A single controller can register multiple identities, and self-attestation restrictions do not prevent coordinated attestations between accounts. Applications should independently establish identity and trust requirements before relying on these scores.

## Deployment

```bash
export PRIVATE_KEY=0x...
export BASE_SEPOLIA_RPC=https://sepolia.base.org

npx hardhat run scripts/deploy.ts --network baseTestnet
```

Artifacts in `artifacts/`. Typechain types generated to `typechain-types/`.

## ERC-8004 alignment

The `IdentityRegistry` contract follows ERC-8004's agent identity pattern — minimal on-chain identity (owner address, metadata URI, registration timestamp) with resolver functions compatible with the ERC-8004 resolver interface. The `ReputationRegistry` is a complementary extension, not part of the ERC.

## License

MIT

## Tests

```bash
npm test
```
