import { MDocument } from "@mastra/rag";
import { LibSQLVector } from "@mastra/libsql";
import { google } from "@ai-sdk/google";
import { createTool } from "@mastra/core/tools";
import { embedMany, embed } from "ai";
import { z } from "zod";

// Dummy policy text
const policyText = `
# Motor Insurance Policy

## Coverage
This policy covers damages to the insured vehicle caused by:
1. Accidental collision.
2. Fire, explosion, self-ignition or lightning.
3. Burglary, housebreaking or theft.
4. Natural calamities like earthquake, flood, etc.

## Exclusions
The policy does not cover:
1. Normal wear and tear.
2. Mechanical or electrical breakdown.
3. Damage caused by a person driving without a valid license.
4. Damage caused while driving under the influence of alcohol or drugs.

## Claims Process
1. Inform the insurance company immediately.
2. File an FIR if required (e.g., theft, major accident).
3. Submit the claim form along with documents (RC, DL, Policy Copy, FIR).
4. A surveyor will inspect the vehicle.
5. Approval and settlement.

# Medical Insurance Policy

## Coverage
1. Hospitalization expenses (room rent, nursing, etc.).
2. Pre and post-hospitalization expenses.
3. Day care procedures.
4. Ambulance charges.

## Exclusions
1. Pre-existing diseases (waiting period applies).
2. Cosmetic surgeries.
3. Dental treatment (unless due to accident).
4. Self-inflicted injuries.

## Claims Process
1. Cashless: Show health card at network hospital.
2. Reimbursement: Pay bills and submit claim with original documents.
`;

// Initialize Vector Store
// Using in-memory for simplicity as requested, but could be file-based
export const vectorStore = new LibSQLVector({
  connectionUrl: ":memory:",
});

const indexName = "policy_embeddings";
const embeddingModel = google.textEmbeddingModel("text-embedding-004");

// Function to ingest documents
export async function ingestPolicyDocs() {
  try {
    // Create index
    await vectorStore.createIndex({
      indexName,
      dimension: 768, // text-embedding-004 dimension
    });

    const doc = MDocument.fromText(policyText);

    const chunks = await doc.chunk({
      strategy: "recursive",
      maxSize: 512,
      overlap: 50,
    });

    const { embeddings } = await embedMany({
      model: embeddingModel,
      values: chunks.map((c) => c.text),
    });

    await vectorStore.upsert({
      indexName,
      vectors: embeddings,
      metadata: chunks.map((c) => ({ text: c.text })),
    });

    console.log("Policy documents ingested successfully.");
  } catch (error) {
    console.error("Error ingesting policy docs:", error);
  }
}

// Create the tool
export const policyTool = createTool({
  id: "policy-search",
  description:
    "Search for information related to insurance policies (motor, medical, etc.) and claims processes.",
  inputSchema: z.object({
    query: z.string().describe("The search query"),
  }),
  outputSchema: z.object({
    results: z.array(
      z.object({
        text: z.string(),
        score: z.number(),
      })
    ),
  }),
  execute: async ({ context }) => {
    const { embedding } = await embed({
      model: embeddingModel,
      value: context.query,
    });

    const results = await vectorStore.query({
      indexName,
      queryVector: embedding,
      topK: 3,
    });

    return {
      results: results.map((r) => ({
        text: (r.metadata?.text as string) || "",
        score: r.score,
      })),
    };
  },
});
