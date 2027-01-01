import { expect } from "chai";
import type { Address, PublicClient } from "viem";
import { SigilVerify } from "../src/verify";
import type { Attestation } from "../src/types";

describe("SigilVerify freshness", function () {
  const address: Address = "0x1111111111111111111111111111111111111111";
  const client = {
    readContract: async () => ({ active: true }),
  } as unknown as PublicClient;

  function attestation(timestamp: bigint): Attestation {
    return {
      attestor: address,
      subject: "0x2222222222222222222222222222222222222222",
      outcome: "delivered",
      onTime: true,
      timestamp,
      signature: "0x",
    };
  }

  it("rejects timestamps in the future", async function () {
    const verifier = new SigilVerify(client, address, 60);
    const result = await verifier.verify(attestation(BigInt(Math.floor(Date.now() / 1000)) + 3600n));
    expect(result.valid).to.be.false;
    expect(result.reason).to.contain("future");
  });

  it("preserves fresh and stale timestamp checks", async function () {
    const verifier = new SigilVerify(client, address, 60);
    const now = BigInt(Math.floor(Date.now() / 1000));
    expect((await verifier.verify(attestation(now - 1n))).valid).to.be.true;
    expect((await verifier.verify(attestation(now - 61n))).valid).to.be.false;
  });

  it("rejects invalid maximum age settings up front", function () {
    for (const age of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => new SigilVerify(client, address, age)).to.throw(RangeError);
    }
  });
});
