import { StateGraph, START, END } from "@langchain/langgraph";
import { LLMNode, ToolNode } from "./node.js";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import rl from "../../utils/readline.js";
import * as z from "zod";

const stateFormat = z.object({
    messages: z.array(z.any())
});

const graph = new StateGraph(stateFormat)

    .addNode("LLMNode", LLMNode)
    .addNode("ToolNode", ToolNode)

    .addEdge(START, "LLMNode")

    .addConditionalEdges(
        "LLMNode",
        (state) => {
            const lastMessage =
                state.messages[state.messages.length - 1];

            if (lastMessage.tool_calls?.length > 0) {
                return "ToolNode";
            }

            return "__end__";
        },
        {
            ToolNode: "ToolNode",
            __end__: END
        }
    )

    .addEdge("ToolNode", "LLMNode")

    .compile();


export default async function initGraph() {

    let messages = [
        new SystemMessage(`
            You are a helpful AI coding assistant.

            Rules:
            - Respond in simple Caveman-style language.
            - Keep responses under 10 words when possible.
            - Use available tools when file operations are requested.
            - Use listFiles to explore project files.
            - Use readFiles to read file contents.
            - Use upsertFiles to create or update files.
            - Never claim a file operation succeeded without using its tool.
            - Never access files outside the project directory.

            Current working directory: ${process.cwd()}
        `)
    ];

    while (true) {

        try {
            const userInput = await rl.question("[user]: ");

            if (userInput.trim().toLowerCase() === "exit") {
                console.log("Goodbye!");
                break;
            }

            if (!userInput.trim()) continue;

            messages.push(new HumanMessage(userInput));

            const response = await graph.invoke(
                { messages },
                {
                    configurable: {
                        username: "Sonu"
                    }
                }
            );

            messages = response.messages;

        } catch (error) {
            console.error("\n[Error]:", error.message);
        }
    }
}
