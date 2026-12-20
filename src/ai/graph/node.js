import { ChatGroq } from "@langchain/groq";
import { getapikey } from "../../utils/file.utils.js";
import { ToolMessage } from "@langchain/core/messages";
import rl from "../../utils/readline.js";

import {
    upsertFilesTool,
    readFiles,
    listFiles
} from "../tools/files.tool.js";


export async function LLMNode(state, config) {

    const result = await getapikey();

    if (result.error) {
        throw new Error(result.error);
    }

    const model = new ChatGroq({
        model: "openai/gpt-oss-120b",
        apiKey: result.apikey,
        temperature: 0
    });

    // Bind all available tools
    const modelWithTool = model.bindTools([
        upsertFilesTool,
        readFiles,
        listFiles
    ]);

    const stream = await modelWithTool.stream(state.messages);

    process.stdout.write("[AI]: ");

    let aiMessage = null;

    for await (const chunk of stream) {

        if (chunk.text) {
            process.stdout.write(chunk.text);
        }

        if (!aiMessage) {
            aiMessage = chunk;
        } else {
            aiMessage = aiMessage.concat(chunk);
        }
    }

    process.stdout.write("\n");

    if (!aiMessage) {
        throw new Error("LLM returned an empty response");
    }

    return {
        messages: [
            ...state.messages,
            aiMessage
        ]
    };
}


export async function ToolNode(state, config) {

    const messages = state.messages;

    const lastMessage = messages[messages.length - 1];

    const toolCalls = lastMessage.tool_calls || [];

    const toolResults = [];

    // Available tools
    const availableTools = {
        upsertFiles: upsertFilesTool,
        readFiles: readFiles,
        listFiles: listFiles
    };

    // Execute tools one by one
    for (const toolCall of toolCalls) {

        let result;

        switch (toolCall.name) {

            // Create or update files
            case "upsertFiles": {

                const files = toolCall.args.files || [];

                process.stdout.write(
                    `[Tool]: Creating/updating files: ${
                        files.map(file => file.path).join(", ")
                    }\n`
                );

                const userInput = await rl.question(
                    "Do you want to proceed? (yes/no): "
                );

                if (userInput.trim().toLowerCase() !== "yes") {

                    result = "User rejected file creation/update.";

                    break;
                }

                result = await availableTools.upsertFiles.invoke(
                    toolCall.args
                );

                break;
            }

            // Read files
            case "readFiles": {

                process.stdout.write(
                    `[Tool]: Reading files\n`
                );

                result = await availableTools.readFiles.invoke(
                    toolCall.args
                );

                break;
            }

            // List files
            case "listFiles": {

                process.stdout.write(
                    `[Tool]: Listing files\n`
                );

                result = await availableTools.listFiles.invoke(
                    toolCall.args
                );

                break;
            }

            default: {

                result = `Unknown tool: ${toolCall.name}`;

                break;
            }
        }

        // Send tool result back to LLM
        toolResults.push(
            new ToolMessage({
                content: typeof result === "string"
                    ? result
                    : JSON.stringify(result),

                tool_call_id: toolCall.id
            })
        );
    }

    return {
        messages: [
            ...messages,
            ...toolResults
        ]
    };
}
