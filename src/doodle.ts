export type Point = {
    x: number
    y: number
}

class Line {
    color: string
    width: number
    fill: boolean
    close: boolean
    points: Point[]
    constructor(color: string, width: number, fill: boolean, close: boolean) {
        this.color = color
        this.width = width
        this.fill = fill
        this.close = close
        this.points = []
    }
}

const ERASE_COLOR = '#0f0'
const colors = [
    ERASE_COLOR,
    '#fff',
    '#ddd',
    '#bbb',
    '#999',
    '#777',
    '#555',
    '#333',
    '#111',
    '#639', //
    '#939', //
    '#936', //
    '#933', //
    '#633', //
    '#963', //
    '#993', //
    '#693', //
    '#393', //
    '#363', //
    '#396', //
    '#399', //
    '#369', //
    '#339', //
    '#336', //
]

// Draw
export function smoothSpline(ctx: CanvasRenderingContext2D, points: Point[], tension = 0.5): void {
    const s = canvas.width
    // 0
    if (points.length === 0) {
        return
    }
    ctx.moveTo(points[0].x * s, points[0].y * s)
    // 1
    if (points.length === 1) {
        ctx.lineTo((points[0].x + 0.0001) * s, points[0].y * s)
        return
    }
    // 2
    if (points.length === 2) {
        ctx.lineTo((points[1].x + 0.0001) * s, points[1].y * s)
        return
    }
    // 3-
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = i === 0 ? points[0] : points[i - 1]
        const p1 = points[i]
        const p2 = points[i + 1]
        const p3 = i === points.length - 2 ? points[points.length - 1] : points[i + 2]
        const cp1x = p1.x + ((p2.x - p0.x) / 6) * (tension * 2)
        const cp1y = p1.y + ((p2.y - p0.y) / 6) * (tension * 2)
        const cp2x = p2.x - ((p3.x - p1.x) / 6) * (tension * 2)
        const cp2y = p2.y - ((p3.y - p1.y) / 6) * (tension * 2)
        ctx.bezierCurveTo(cp1x * s, cp1y * s, cp2x * s, cp2y * s, p2.x * s, p2.y * s)
    }
}

// Inputs
const colorsElem = document.querySelector('#colors') as HTMLDivElement
const undoElem = document.querySelector('#undo') as HTMLButtonElement
const lineWidthElem = document.querySelector('#line-width') as HTMLSelectElement
const fillElem = document.querySelector('#fill') as HTMLInputElement
const closeElem = document.querySelector('#close') as HTMLInputElement
const saveElem = document.querySelector('#save') as HTMLButtonElement
const shareElem = document.querySelector('#share') as HTMLButtonElement

// Init
const canvas = document.querySelector('#canvas') as HTMLCanvasElement
let ctx = canvas.getContext('2d') as CanvasRenderingContext2D
const lines: Line[] = []
let currentColor = '#666'
canvas.style.boxShadow = `0 0 5px 5px ${currentColor}`
for (let color of colors) {
    const colorButton = document.createElement('button')
    colorButton.style.backgroundColor = color
    colorButton.addEventListener('click', () => {
        currentColor = color
        canvas.style.boxShadow = `0 0 5px 5px ${currentColor}`
    })
    colorsElem.appendChild(colorButton)
}

// Render
function render() {
    ctx.save()
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const s = canvas.width
    for (let line of lines) {
        ctx.lineWidth = line.width * 3 * s
        ctx.strokeStyle = '#fff'
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        smoothSpline(ctx, line.points)
        if (!(!line.close && !line.fill)) {
            ctx.closePath()
        }
        ctx.stroke()
        if (line.fill) {
            ctx.fill()
        }
    }
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        ctx.lineWidth = line.width * s
        ctx.strokeStyle = line.color
        ctx.beginPath()
        smoothSpline(ctx, line.points)
        if (i === lines.length - 1 && currentPoint && currentColor !== ERASE_COLOR) {
            ctx.lineTo(currentPoint.x * s, currentPoint.y * s)
        }
        if (line.close) {
            ctx.closePath()
        }
        ctx.stroke()
    }
    ctx.restore()
}
function resize() {
    canvas.height = canvas.width = Math.min(window.innerWidth, window.innerHeight, 630) - 30
    ctx = canvas.getContext('2d') as CanvasRenderingContext2D
    render()
}
window.addEventListener('resize', () => resize())
resize()

// Button
undoElem.addEventListener('click', () => {
    if (lines.length === 0) {
        return
    }
    lines.pop()
    render()
})
saveElem.addEventListener('click', () => {
    const link = document.createElement('a')
    link.download = 'image.png'
    link.href = canvas.toDataURL('image/png')
    link.click()
})
shareElem.addEventListener('click', async () => {
    const blob = (await new Promise((resolve) => {
        // @ts-ignore
        canvas.toBlob(resolve, 'image/png')
    })) as Blob
    if (!blob) {
        return
    }
    const file = new File([blob], 'image.png', { type: 'image/png' })
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
            files: [file],
            title: 'Share!',
            text: 'Image!',
        })
    }
})

// Event
let currentPoint: Point | undefined = undefined
let activePointerId: number | null = null
function getXYByE(e: PointerEvent): Point {
    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) / canvas.width
    const y = (e.clientY - rect.top) / canvas.width
    return { x, y }
}
canvas.addEventListener('pointerdown', (e) => {
    if (currentPoint) {
        return
    }
    const point = getXYByE(e)
    currentPoint = point
    activePointerId = e.pointerId
    canvas.setPointerCapture(e.pointerId)
    if (currentColor === ERASE_COLOR) {
        return
    }
    const lineWidth = parseFloat(lineWidthElem.value)
    const line = new Line(currentColor, lineWidth, fillElem.checked, closeElem.checked)
    lines.push(line)
    line.points.push(point)
    render()
})
canvas.addEventListener('pointermove', (e) => {
    if (!currentPoint || e.pointerId !== activePointerId) {
        return
    }
    const point = getXYByE(e)
    currentPoint = point
    // Erase
    if (currentColor === ERASE_COLOR) {
        const r = parseInt(lineWidthElem.value) / 2
        for (let i = lines.length - 1; i >= 0; i--) {
            const line = lines[i]
            let shouldRemove = false
            for (let target of line.points) {
                if (Math.hypot(target.y - point.y, target.x - point.x) < line.width) {
                    shouldRemove = true
                    break
                }
            }
            if (shouldRemove) {
                lines.splice(i, 1)
            }
        }
        render()
        return
    }
    // Draw
    const line = lines[lines.length - 1]
    const lastPoint = line.points[line.points.length - 1]
    if (lastPoint && Math.hypot(lastPoint.y - point.y, lastPoint.x - point.x) < line.width / 2) {
        render()
        return
    }
    line.points.push(point)
    render()
})
const upFn = (e: PointerEvent) => {
    if (!currentPoint || e.pointerId !== activePointerId) {
        return
    }
    currentPoint = undefined
    activePointerId = null
    if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId)
    }
    if (currentColor === ERASE_COLOR) {
        return
    }
    const point = getXYByE(e)
    const line = lines[lines.length - 1]
    line.points.push(point)
    render()
}
canvas.addEventListener('pointerleave', upFn)
canvas.addEventListener('pointercancel', upFn)
canvas.addEventListener('pointerup', upFn)
