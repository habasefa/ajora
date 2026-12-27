// Set here, because `NODE_ENV=…` in a script does not work on Windows.
process.env.NODE_ENV = "development";
await import("./index.js");
