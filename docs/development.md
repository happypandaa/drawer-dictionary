# Development

The application source is in src/, and Vite builds dist/. Read panda.json for the actual build script. Use the platform Build action, then run app reload. The next open reads this same folder. The platform does not retain versions or roll back a failed build. Use Git to save and revert code.

Load the platform SDK as a normal script from /_platform/sdk.js before application modules, then use window.panda. Types are in src/panda.d.ts. SQL/files use /_platform/api/v1/ and need platform.sdkApiVersion:1. Public typed configuration comes from /_platform/config.json or window.panda.config(), including when the data SDK is disabled. Do not parse the project ID from the URL or vendor the SDK.

File data belongs in data/ and is excluded from Git by default. Ask the user before deleting it. Browser data lives in the platform window storage and is always cleared when the application is removed. While the application is open, change SQLite through the platform CLI. A declared backend and agent may share it using a 5000 ms busy timeout and short transactions; perform network work outside transactions. Never replace the database, WAL or SHM files. After it is fully closed, direct database work is allowed.
