import { expect } from "chai";
import { ReputationAggregator } from "../src/reputation";
import type { Attestation } from "../src/types";
import type { Address } from "viem";

describe("ReputationAggregator collusion risk", function () {
  const aggregator = new ReputationAggregator();
  function attestation(index: number): Attestation {
    return {
      attestor: `0x${index.toString(16).padStart(40, "0")}` as Address,
      subject: "0x2222222222222222222222222222222222222222",
      outcome: "delivered",
      onTime: true,
      timestamp: 0n,
      signature: "0x",
    };
  }

  it("handles large sets of distinct attestors without overflowing the call stack", function () {
    const attestations = Array.from({ length: 150_000 }, (_, i) => attestation(i + 1));
    expect(aggregator.collusionRisk(attestations)).to.equal(1 / attestations.length);
    attestations.push(attestations[0], attestations[0]);
    expect(aggregator.collusionRisk(attestations)).to.equal(3 / attestations.length);
  });

  it("preserves empty and repeated-attestor results", function () {
    expect(aggregator.collusionRisk([])).to.equal(0);
    expect(aggregator.collusionRisk([attestation(10), attestation(10), attestation(11)])).to.equal(2 / 3);
  });
});
