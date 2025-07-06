export const defaultSettings = {
  deepseekchatapiKey: import.meta.env.VITE_DEEPSEEK_CHAT_API_KEY,
  deepseekchatapiUrl: import.meta.env.VITE_DEEPSEEK_CHAT_API_URL,
  deepseekchatmodel: import.meta.env.VITE_DEEPSEEK_CHAT_MODEL,

  deepseekreasonerapiKey: import.meta.env.VITE_DEEPSEEK_REASONER_API_KEY,
  deepseekreasonerapiUrl: import.meta.env.VITE_DEEPSEEK_REASONER_API_URL,
  deepseekreasonermodel: import.meta.env.VITE_DEEPSEEK_REASONER_MODEL,

  openRouterApiKey: import.meta.env.VITE_OPENROUTER_API_KEY,
  openRouterApiUrl: import.meta.env.VITE_OPENROUTER_API_URL,
  openRouterModel: import.meta.env.VITE_OPENROUTER_MODEL,
};

export const defaultHTML = `<!DOCTYPE html>
<html>
  <head>
    <title>My app</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta charset="utf-8">
    <script src="https://cdn.tailwindcss.com"></script>
  </head>
  <body class="flex justify-center items-center h-screen overflow-hidden bg-white font-sans text-center px-6">
    <div class="w-full">
      <span class="text-xs rounded-full mb-2 inline-block px-2 py-1 border border-amber-500/15 bg-amber-500/15 text-amber-500">🔥 New version dropped!</span>
      <h1 class="text-4xl lg:text-6xl font-bold font-sans">
        <span class="text-2xl lg:text-4xl text-gray-400 block font-medium">I'm ready to work,</span>
        Ask me anything.
      </h1>
    </div>
      <img src="https://siteai.kodetr.com/arrow.svg" class="absolute bottom-8 left-0 w-[100px] transform rotate-[30deg]" />
    <script></script>
  </body>
</html>
`;



