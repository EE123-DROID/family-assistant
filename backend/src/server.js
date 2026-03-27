import app from "./app.js";
import { env } from "./config/env.js";

app.listen(env.port, env.host, () => {
  console.log(`family-fig-backend is running on http://${env.host}:${env.port}`);
});
