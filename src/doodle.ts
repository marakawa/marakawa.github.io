export type Point = {
    x: number
    y: number
}

class Line {
    color: string
    width: number
    points: Point[]
    constructor(color: string, width: number) {
        this.color = color
        this.width = width
        this.points = []
    }
}

// Draw
export function drawSmoothSpline(
    ctx: CanvasRenderingContext2D,
    points: Point[],
    tension = 0.5,
): void {
    // 0
    if (points.length === 0) {
        return
    }
    ctx.beginPath()
    ctx.moveTo(points[0].x, points[0].y)
    // 1
    if (points.length === 1) {
        ctx.lineTo(points[0].x + 0.0001, points[0].y)
        ctx.stroke()
        return
    }
    // 2
    if (points.length === 2) {
        ctx.lineTo(points[1].x + 0.0001, points[1].y)
        ctx.stroke()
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
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y)
    }
    ctx.stroke()
}

// Inputs
const colorsElem = document.querySelector('#colors') as HTMLDivElement
const undoElem = document.querySelector('#undo') as HTMLButtonElement
const bgElem = document.querySelector('#bg') as HTMLSelectElement
const lineWidthElem = document.querySelector('#line-width') as HTMLInputElement
const bombElem = document.querySelector('#bomb') as HTMLInputElement
const shareElem = document.querySelector('#share') as HTMLButtonElement

// Init
const canvas = document.querySelector('#canvas') as HTMLCanvasElement
canvas.height = canvas.width = Math.min(window.innerWidth, window.innerHeight, 630) - 30
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
const lines: Line[] = []
let currentColor = '#666'
canvas.style.boxShadow = `0 0 5px 5px ${currentColor}`
const colors = [
    '#eee',
    '#aaa',
    '#777',
    '#444',
    '#111',
    '#933',
    '#963',
    '#993',
    '#693',
    '#393',
    '#363',
    '#369',
    '#399',
    '#339',
    '#336',
    '#936',
    '#939',
]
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
    if (bgElem.value === 'white') {
        ctx.fillStyle = 'white'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
    } else if (bgElem.value === 'black') {
        ctx.fillStyle = 'black'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
    } else if (bgElem.value === 'circle') {
        ctx.beginPath()
        ctx.arc(canvas.width / 2, canvas.height / 2, canvas.width / 2, 0, Math.PI * 2)
        ctx.fillStyle = 'white'
        ctx.fill()
        ctx.closePath()
    }
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (let line of lines) {
        ctx.lineWidth = line.width
        ctx.strokeStyle = line.color
        drawSmoothSpline(ctx, line.points, 0.5)
    }
    ctx.restore()
}

// Button
undoElem.addEventListener('click', () => {
    if (lines.length === 0) {
        return
    }
    lines.pop()
    render()
})
bgElem.addEventListener('change', () => {
    render()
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
let isPointerDown = false
let activePointerId: number | null = null
function getXYByE(e: PointerEvent): Point {
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    return { x, y }
}
canvas.addEventListener('pointerdown', (e) => {
    if (isPointerDown) {
        return
    }
    const point = getXYByE(e)
    // Bomb
    if (bombElem.checked) {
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
    isPointerDown = true
    activePointerId = e.pointerId
    canvas.setPointerCapture(e.pointerId)
    const line = new Line(currentColor, parseInt(lineWidthElem.value))
    lines.push(line)
    line.points.push(point)
    render()
})
canvas.addEventListener('pointermove', (e) => {
    if (!isPointerDown || e.pointerId !== activePointerId) {
        return
    }
    const point = getXYByE(e)
    const line = lines[lines.length - 1]
    const lastPoint = line.points[line.points.length - 1]
    if (lastPoint && Math.hypot(lastPoint.y - point.y, lastPoint.x - point.x) < line.width / 2) {
        return
    }
    line.points.push(point)
    render()
})
const upFn = (e: PointerEvent) => {
    if (!isPointerDown || e.pointerId !== activePointerId) {
        return
    }
    isPointerDown = false
    activePointerId = null
    if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId)
    }
    const point = getXYByE(e)
    const line = lines[lines.length - 1]
    line.points.push(point)
    render()
}
canvas.addEventListener('pointerleave', upFn)
canvas.addEventListener('pointercancel', upFn)
canvas.addEventListener('pointerup', upFn)
render()
