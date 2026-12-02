import { baseline, verifyUpstream } from './web-source.mjs';

try {
  verifyUpstream();
  console.log(`Upstream audit: PASS (${baseline}). Gallery overlay anchors verified.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
