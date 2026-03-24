import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { registerGetCompletedResultTool } from "./tools/get-completed-result";
import { registerRequestUserInputAppTool } from "./tools/request-user-input";
import { registerRequestUserInputElicitationTool } from "./tools/request-user-input-elicitation";

export function createServer() {
	const server = new McpServer({
		name: "QAFlow",
		version: "0.1.0",
	});

	registerGetCompletedResultTool(server);
	registerRequestUserInputAppTool(server);
	registerRequestUserInputElicitationTool(server);

	return server;
}
