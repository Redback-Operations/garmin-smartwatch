
# WEB-20: AI Running Assistant

## Overview

A local LLM-powered assistant integrated into the Garmin

web application to answer questions about running metrics.

## Requirements

- Node.js

- Ollama

- Llama 3.2 (3B)

## Setup

Install Ollama and download the model:

ollama pull llama3.2:3b

Ensure Ollama is running before starting the backend.

From the web directory, start the backend:

node server/assistant.mjs

In a separate terminal, start the frontend:

npm install

npm run dev

Open a run details page to access the AI Running Assistant.

## Security and Privacy

- Local model inference through Ollama.

- Backend bound to localhost.

- Input validation and request size limits.

- Question length restricted to 500 characters.

- Request timeout and concurrent request protection.

- Instructions to reduce prompt injection and hallucinations.

- Only selected running metrics and the question are sent

  to the model.

## Limitations

- Local development prototype.

- Ollama must be installed and running.

- AI responses may contain inaccuracies.

- Prompt injection protection is not guaranteed.

- Not intended for medical advice.

- Production deployment requires further review.

- Final WEB-20 requirements require team confirmation.

