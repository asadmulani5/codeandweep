import { app } from "./app.js";
import { problems } from "./problems.js";
import { syncProblems } from "./db.js";
import { assertAuthConfig } from "./auth.js";

const PORT = process.env.PORT || 4000;

assertAuthConfig();
await syncProblems(problems);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
