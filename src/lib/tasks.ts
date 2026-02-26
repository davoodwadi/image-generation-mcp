import { InMemoryTaskStore, InMemoryTaskMessageQueue } from "@modelcontextprotocol/sdk/experimental/tasks/stores/in-memory.js";

// Global task store
export const taskStore = new InMemoryTaskStore();

// Global task message queue
export const taskMessageQueue = new InMemoryTaskMessageQueue();
