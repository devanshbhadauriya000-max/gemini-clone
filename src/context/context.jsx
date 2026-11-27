import { createContext, useState } from "react";

export const Context = createContext();

const ContextProvider = (props) => {

    const [input, setInput] = useState("");
    const [recentPrompt, setRecentPrompt] = useState("");
    const [prevPrompts, setPrevPrompts] = useState([]);
    const [showResult, setShowResult] = useState(false);
    const [loading, setLoading] = useState(false);
    const [resultData, setResultData] = useState("");

    const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

    // Word-by-word response animation
    const delaypara = (index, nextWord) => {
        setTimeout(() => {
            setResultData(prev => prev + nextWord);
        }, 75 * index);
    };

    // New chat
    const newChat = () => {
        setLoading(false);
        setShowResult(false);
        setInput("");
        setResultData("");
        setRecentPrompt("");
    };

    // Send prompt to backend
    const onSent = async (prompt) => {

        const currentPrompt = typeof prompt === "string" ? prompt : input;

        if (!currentPrompt.trim() || loading) return;

        setResultData("");
        setLoading(true);
        setShowResult(true);
        setRecentPrompt(currentPrompt);

        setPrevPrompts(prev => [...prev, currentPrompt]);

        try {

            // Request to Node.js backend
            const response = await fetch(`${API_URL}/api/chat`, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    prompt: currentPrompt
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "API request failed");
            }

            const result = data.text;

            if (typeof result !== "string") {
                throw new Error("Invalid response received from server");
            }

            // Format bold text
            let responseArray = result.split("**");
            let newResponse = "";

            for (let i = 0; i < responseArray.length; i++) {

                if (i === 0 || i % 2 !== 1) {
                    newResponse += responseArray[i];
                }
                else {
                    newResponse += "<b>" + responseArray[i] + "</b>";
                }
            }

            // Format line breaks
            let newResponse2 = newResponse.split("*").join("<br>");

            // Word-by-word animation
            let newResponseArray = newResponse2.split(" ");

            for (let i = 0; i < newResponseArray.length; i++) {

                const nextWord = newResponseArray[i];

                delaypara(i, nextWord + " ");
            }

        } catch (error) {

            console.error("Gemini API Error:", error);

            setResultData(
                error.message || "Something went wrong. Please try again."
            );

        } finally {

            setLoading(false);
            setInput("");

        }
    };

    const contextValue = {
        prevPrompts,
        setPrevPrompts,
        onSent,
        setRecentPrompt,
        recentPrompt,
        showResult,
        loading,
        resultData,
        input,
        setInput,
        newChat
    };

    return (
        <Context.Provider value={contextValue}>
            {props.children}
        </Context.Provider>
    );
};

export default ContextProvider;