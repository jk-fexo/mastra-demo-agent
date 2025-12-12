import "./mastra/index";
import { mastra } from "./mastra/index";

async function run() {
  const agent = mastra.getAgent("insuranceAgent");
  const res = await agent.generate(
    "Please look up latest motor insurance policy exclusions for theft in India and cite the top web sources you used."
  );
  console.log("Agent response:");
  console.log(res.text);
}

run().catch((e) => console.error(e));
