import { expect } from "chai";
import type { Address, PublicClient } from "viem";
import { SigilResolve } from "../src/resolve";

const address: Address = "0x1111111111111111111111111111111111111111";
const other: Address = "0x2222222222222222222222222222222222222222";

describe("SigilResolve cache isolation", function () {
  it("does not let callers modify cached profiles or nested attestations", async function () {
    let reads = 0;
    const client = {
      readContract: async ({ functionName }: { functionName: string }) => {
        reads += 1;
        if (functionName === "resolve") {
          return { metadataURI: "ipfs://original", registeredAt: 1n, active: false };
        }
        return [{ attestor: other, subject: address, outcome: "delivered", onTime: false, timestamp: 1n, signature: "0x" }];
      },
    } as unknown as PublicClient;
    const resolver = new SigilResolve(client, address, other);
    const first = await resolver.resolve(address);
    first.active = true;
    first.reputation.score = 100;
    first.reputation.outcomes.delivered = 99;
    first.attestations[0].onTime = true;
    first.attestations.push(first.attestations[0]);
    const second = await resolver.resolve(address);
    expect(reads).to.equal(2);
    expect(second.active).to.be.false;
    expect(second.reputation.score).to.equal(0);
    expect(second.reputation.outcomes.delivered).to.equal(1);
    expect(second.attestations).to.have.length(1);
    expect(second.attestations[0].onTime).to.be.false;
    second.reputation.outcomes.delivered = 42;
    expect((await resolver.resolve(address)).reputation.outcomes.delivered).to.equal(1);
    expect(reads).to.equal(2);
  });
});
