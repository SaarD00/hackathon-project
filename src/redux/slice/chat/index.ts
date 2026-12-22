import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type ChatRole = "user" | "assistant";
export type ChatModel = "3.1 Pro" | "3 Flash";
export type ChatStatus = "pending" | "done" | "error";

export interface ChatMessage {
    id: string;
    role: ChatRole;
    content: string;
    timestamp: number;
    model?: ChatModel;
    shapeId?: string;
    shapeLabel?: string;
    status?: ChatStatus;
}

interface ChatState {
    messages: ChatMessage[];
}

const initialState: ChatState = {
    messages: [],
};

const chatSlice = createSlice({
    name: "chat",
    initialState,
    reducers: {
        setChatMessages: (state, action: PayloadAction<ChatMessage[]>) => {
            state.messages = action.payload;
        },
        addChatMessage: (state, action: PayloadAction<ChatMessage>) => {
            state.messages.push(action.payload);
        },
        updateChatMessage: (
            state,
            action: PayloadAction<{ id: string; patch: Partial<ChatMessage> }>
        ) => {
            const target = state.messages.find((m) => m.id === action.payload.id);
            if (target) {
                Object.assign(target, action.payload.patch);
            }
        },
        clearChatMessages: (state) => {
            state.messages = [];
        },
    },
});

export const {
    setChatMessages,
    addChatMessage,
    updateChatMessage,
    clearChatMessages,
} = chatSlice.actions;

export default chatSlice.reducer;
