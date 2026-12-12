import JSZip from 'jszip'
import { emojiDict } from './text_to_gboard_dict'

const lineNumbersElem = document.querySelector('#line-numbers') as HTMLDivElement
const inputElem = document.querySelector('#input') as HTMLTextAreaElement
const clearBtnElem = document.querySelector('#clear-btn') as HTMLButtonElement
const lenInputElem = document.querySelector('#len-input') as HTMLInputElement
const splitZhElem = document.querySelector('#split-zh-check') as HTMLInputElement
const langInputElem = document.querySelector('#lang-input') as HTMLInputElement
const logElem = document.querySelector('#log') as HTMLSpanElement
const dlBtnElem = document.querySelector('#dl-btn') as HTMLButtonElement

type Dict = string[][]

const addToDict = (dict: Dict, left: string, right: string, lang?: string) => {
    const matches = dict.find((item) => item[0] === left && item[1] === right)
    if (matches) return
    lang = lang ?? langInputElem.value.trim()
    dict.push([left, right, lang])
}

function createDict(): Dict {
    let dict: Dict = []
    const shortcutLength = parseInt(lenInputElem.value)
    const lowerTexts = inputElem.value.toLowerCase().split('\n')

    // Input
    for (let rawLine of lowerTexts) {
        const line = rawLine.trim()
        if (line.length === 0) continue
        const delimiter = /[,\/]/
        if (line.indexOf('　') >= 0) {
            const words = line.split('　')
            const left = words[0].trim()
            words.slice(1).forEach((rawRights) => {
                const isMultiple = Boolean(rawRights.match(delimiter))
                const rights = rawRights.split(delimiter)
                for (let rawWord of rights) {
                    if (splitZhElem.checked) {
                        // Split ZH
                        const chars = left.trim().split('')
                        const sounds = rawWord.trim().split(' ')
                        for (let c = 0; c < Math.min(chars.length, sounds.length); c++) {
                            const char = chars[c]
                            const sound = sounds[c]
                            if (isMultiple) {
                                addToDict(dict, sound, char)
                            } else {
                                addToDict(dict, char, sound)
                            }
                        }
                    }
                    const right = rawWord.trim().replace(/ /g, '')
                    if (right.trim().length === 0) continue
                    if (isMultiple) {
                        addToDict(dict, right, left)
                    } else {
                        addToDict(dict, left, right)
                    }
                }
            })
        } else if (line.match(delimiter)) {
            const words = line.split(delimiter)
            words.forEach((rawWord) => {
                const word = rawWord.trim().replace(/ /g, '')
                addToDict(dict, word, word.slice(0, shortcutLength))
            })
        } else {
            continue
        }
    }
    dict = dict.sort((a, b) => a[0].localeCompare(b[0]))
    return dict
}

// LS, Line Num
const LS_KEY = 't2gb_txt'
inputElem.value = localStorage.getItem(LS_KEY) || ''
function save() {
    localStorage.setItem(LS_KEY, inputElem.value)
}
function updateLineNumbers() {
    lineNumbersElem.innerHTML = ''
    const lines = inputElem.value.split('\n')
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        const n = i + 1
        const numElem = document.createElement('span')
        numElem.innerText = `${n}`
        if (line.indexOf('　') >= 0) {
            numElem.style.background = 'rgba(255, 255, 255, 0.1)'
            numElem.addEventListener('click', () => {
                speak(line.split('　')[0])
            })
        }
        lineNumbersElem.appendChild(numElem)
        lineNumbersElem.appendChild(document.createElement('br'))
    }
}
inputElem.addEventListener('input', () => {
    updateLineNumbers()
    save()
})
inputElem.addEventListener('scroll', () => {
    lineNumbersElem.scrollTop = inputElem.scrollTop
})
updateLineNumbers()
clearBtnElem.addEventListener('click', () => {
    inputElem.value = ''
    updateLineNumbers()
    save()
})

// DL
dlBtnElem.addEventListener('click', () => {
    const dict = createDict()
    logElem.textContent = `${dict.length} words`
    // Default
    const defaultDict = JSON.parse(JSON.stringify(emojiDict))
    for (let item of defaultDict) {
        addToDict(dict, item[0], item[1], item[2] ?? '')
    }
    generateGboardZip(dict).then((blob) => {
        downloadBlob(blob, 'PersonalDictionary.zip')
    })
})

// DL
async function generateGboardZip(
    jsonInput: Dict,
    outputFileName: string = 'dictionary.txt',
): Promise<Blob> {
    let txtContent = ''
    txtContent += '# Gboard Dictionary version:2\n'
    txtContent += '# Gboard Dictionary format:shortcut	word	language_tag	pos_tag\n'
    for (const [word, shortcut, lang] of jsonInput) {
        txtContent += `${shortcut}\t${word}\t${lang}\t\n`
    }
    const zip = new JSZip()
    zip.file(outputFileName, txtContent)
    const zipBlob = await zip.generateAsync({ type: 'blob' })
    return zipBlob
}

// DL
function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
}

// Speak
function speak(text: string, lang?: string) {
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang ?? 'zh-CN' // "ja-JP"
    utterance.rate = 0.33 // 0.1〜10, 1
    utterance.pitch = 1.0 // 0〜2, 1
    utterance.volume = 1.0 // 0〜1, 1
    window.speechSynthesis.speak(utterance)
}
