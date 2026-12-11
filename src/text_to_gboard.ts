import JSZip from 'jszip'
import { emojiDict } from './text_to_gboard_dict'

const inputElem = document.querySelector('#input') as HTMLTextAreaElement
const outputElem = document.querySelector('#output') as HTMLTextAreaElement
const lenInputElem = document.querySelector('#len-input') as HTMLInputElement
const splitZhElem = document.querySelector('#split-zh-check') as HTMLInputElement
const langInputElem = document.querySelector('#lang-input') as HTMLInputElement
const updateBtnElem = document.querySelector('#update-btn') as HTMLButtonElement
const dlBtnElem = document.querySelector('#dl-btn') as HTMLButtonElement

type Dict = string[][]

function createDict(): Dict {
    let dict: Dict = []
    const shortcutLength = parseInt(lenInputElem.value)
    const lowerTexts = inputElem.value.toLowerCase().split('\n')

    const addToDict = (left: string, right: string) => {
        const matches = dict.find((item) => item[0] === left && item[1] === right)
        if (matches) return
        dict.push([left, right])
    }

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
                                addToDict(sound, char)
                            } else {
                                addToDict(char, sound)
                            }
                        }
                    }
                    const right = rawWord.trim().replace(/ /g, '')
                    if (right.trim().length === 0) continue
                    if (isMultiple) {
                        addToDict(right, left)
                    } else {
                        addToDict(left, right)
                    }
                }
            })
        } else if (line.match(delimiter)) {
            const words = line.split(delimiter)
            words.forEach((rawWord) => {
                const word = rawWord.trim().replace(/ /g, '')
                addToDict(word, word.slice(0, shortcutLength))
            })
        } else {
            continue
        }
    }

    // Default
    const defaultDict = JSON.parse(JSON.stringify(emojiDict))
    for (let item of defaultDict) {
        addToDict(item[0], item[1])
    }

    dict = dict.sort((a, b) => a[0].localeCompare(b[0]))
    return dict
}

updateBtnElem.addEventListener('click', () => {
    outputElem.value = JSON.stringify(createDict(), undefined, 4)
})

dlBtnElem.addEventListener('click', () => {
    const dict = createDict()
    generateGboardZip(dict).then((blob) => {
        downloadBlob(blob, 'PersonalDictionary.zip')
    })
})

async function generateGboardZip(
    jsonInput: Dict,
    outputFileName: string = 'dictionary.txt',
): Promise<Blob> {
    const lang = langInputElem.value.trim()
    let txtContent = '# Gboard Dictionary version:1\n'
    for (const [word, shortcut] of jsonInput) {
        txtContent += `${shortcut}\t${word}\t${lang}\n`
    }
    const zip = new JSZip()
    zip.file(outputFileName, txtContent)
    const zipBlob = await zip.generateAsync({ type: 'blob' })
    return zipBlob
}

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
