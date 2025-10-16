// Chave para identificar os dados salvos pela aplicação no navegador
const STORAGE_KEY = "prompts_storage"

// Estado para carregar os prompts salvos e exibir
const state = {
  prompts: [],
  selectedId: null,
}

// Select elements by id and store in a single object
const elements = {
  promptTitle: document.getElementById("prompt-title"),
  promptContent: document.getElementById("prompt-content"),
  titleWrapper: document.getElementById("title-wrapper"),
  contentWrapper: document.getElementById("content-wrapper"),
  btnOpen: document.getElementById("btn-open"),
  btnCollapse: document.getElementById("btn-collapse"),
  sidebar: document.querySelector(".sidebar"),
  btnSave: document.getElementById("btn-save"),
  list: document.getElementById("prompt-list"),
  search: document.getElementById("search-input"),
  btnNew: document.getElementById("btn-new"),
  btnCopy: document.getElementById("btn-outline"),
}
// Atualiza o estado do wrapper com base no conteúdo do elemento
function updateEditableWrapperState(element, wrapper) {
  const hasText = element.textContent.trim().length > 0
  wrapper.classList.toggle("is-empty", !hasText)
}

//
function openSidebar() {
  elements.sidebar.style.display = "flex"
  elements.btnOpen.style.display = "none"
}

function closeSidebar() {
  elements.sidebar.style.display = "none"
  elements.btnOpen.style.display = "block"
}

function updateAllEditableStates() {
  updateEditableWrapperState(elements.promptTitle, elements.titleWrapper)
  updateEditableWrapperState(elements.promptContent, elements.contentWrapper)
}

function attachAllEditableHandlers() {
  elements.promptTitle.addEventListener("input", function () {
    updateEditableWrapperState(elements.promptTitle, elements.titleWrapper)
  })

  elements.promptContent.addEventListener("input", function () {
    updateEditableWrapperState(elements.promptContent, elements.contentWrapper)
  })
}

function save() {
  const title = elements.promptTitle.textContent.trim()
  const content = elements.promptContent.innerHTML.trim()
  const hasContent = elements.promptContent.textContent.trim()

  if (!title || !hasContent) {
    alert("Título e conteúdo não podem estar vazios.")
    return
  }

  if (state.selectedId) {
    const existingPrompt = state.prompts.find((p) => p.id === state.selectedId)
    if(existingPrompt) {
      existingPrompt.title = title || "Sem título"
      existingPrompt.content = content || "Sem conteúdo"
    }
    const idx = state.prompts.findIndex((p) => p.id === state.selectedId)
    if (idx !== -1) {
      // atualiza prompt existente
      state.prompts[idx] = {
        ...state.prompts[idx],
        title,
        content,
      }
    } else {
      // fallback: cria novo se não encontrar
      const newPrompt = {
        id: Date.now().toString(36),
        title,
        content,
      }
      state.prompts.unshift(newPrompt)
      state.selectedId = newPrompt.id
    }
  } else {
    const newPrompt = {
      id: Date.now().toString(36),
      title,
      content,
    }
    state.prompts.unshift(newPrompt)
    state.selectedId = newPrompt.id
  }

  renderList(elements.search.value)
  persist()
  alert("Prompt salvo com sucesso!")
  // prepara UI para novo prompt imediatamente
  add()
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.prompts))
  } catch (error) {
    console.log("Erro ao salvar no localStorage:", error)
  }
}

function load() {
  try {
    const storage = localStorage.getItem(STORAGE_KEY)
    state.prompts = storage ? JSON.parse(storage) : []
    state.selectedId = null
  } catch (error) {
    console.log("Erro ao carregar do localStorage:", error)
  }
}

function createPromptItem(prompt) {
  return `
           <li class="prompt-item" data-id="${prompt.id}" data-action="select">
            <div class="prompt-item-content">
              <span class="prompt-item-title">${prompt.title}</span>
              <span class="prompt-item-description">${prompt.content}</span>
            </div>
            <button class="btn-icon" title="Remove" data-action="remove">
              <img src="assets/remove.svg" alt="Remover" class= "icon-trash" />
            </button>
          </li>
          `
}

function renderList(filterText = "") {
  const filteredPrompts = state.prompts
    .filter((prompt) =>
      prompt.title.toLowerCase().includes(filterText.toLowerCase().trim())
    )
    .map((p) => createPromptItem(p))
    .join("")

  elements.list.innerHTML = filteredPrompts
}

function add() {
  state.selectedId = null
  elements.promptTitle.textContent = ""
  elements.promptContent.textContent = ""
  updateAllEditableStates()
  elements.promptTitle.focus()
}

elements.list.addEventListener("click", function (event) {
  const removeBtn = event.target.closest("[data-action='remove']")
  const item = event.target.closest("[data-id]")

  if (!item) return

  const id = item.getAttribute("data-id")
  state.selectedId = id
   
  if (removeBtn) {
    // Remover prompt.
    state.prompts = state.prompts.filter((p) => p.id !== id)
    renderList(elements.search.value)
    persist()
    return
  }

  if (event.target.closest("[data-action='select']")) {
    const prompt = state.prompts.find((p) => p.id === id)

    if (prompt) {
      elements.promptTitle.textContent = prompt.title
      elements.promptContent.innerHTML = prompt.content
      updateAllEditableStates()
    }
  }
})

function newPrompt() { 
  state.selectedId = null
  elements.promptTitle.textContent = ""
  elements.promptContent.textContent = ""
  updateAllEditableStates()
  elements.promptTitle.focus()
}

function copySelectedPrompt() {
  try {
    const content = elements.promptContent
    if(!navigator.clipboard) {
      console.error("Clipboard API não suportado nesse ambiente.")
      return
    }
    navigator.clipboard.writeText(content.innerText)
    alert("Conteúdo copiado para a área de transferência.")
  } catch (error) {
    console.error("Erro ao copiar para a área de transferência:", error) 
  }
}

// Eventos
elements.btnSave.addEventListener("click", save)
elements.btnNew.addEventListener("click", newPrompt)

// adiciona comportamento do botão de copiar (id "btn-outline")
if (elements.btnCopy) {
  elements.btnCopy.addEventListener("click", function () {
    const textToCopy = elements.promptContent.textContent.trim()
    if (!textToCopy) {
      alert("Nada para copiar.")
      return
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(textToCopy)
        .then(() => alert("Conteúdo copiado para a área de transferência."))
        .catch(() => fallbackCopy(textToCopy))
    } else {
      fallbackCopy(textToCopy)
    }
  })
}

function fallbackCopy(text) {
  const textarea = document.createElement("textarea")
  textarea.value = text
  textarea.style.position = "fixed"
  textarea.style.left = "-9999px"
  document.body.appendChild(textarea)
  textarea.select()
  try {
    document.execCommand("copy")
    alert("Conteúdo copiado para a área de transferência.")
  } catch (e) {
    alert("Não foi possível copiar.")
  }
  document.body.removeChild(textarea)
}

elements.search.addEventListener("input", function (event) {
  renderList(event.target.value)
})

/** Initialize behavior on DOMContentLoaded or immediately if already loaded */
function init() {
  load()
  renderList("")
  attachAllEditableHandlers()
  updateAllEditableStates()

  elements.sidebar.style.display = ""
  elements.btnOpen.style.display = "none"
  elements.btnOpen.addEventListener("click", openSidebar)
  elements.btnCollapse.addEventListener("click", closeSidebar)
}

init()
