'use client'

import Card from './Card'
import { useMemo, useRef, useEffect, useState } from 'react'
import { Canvas, useLoader, useThree, extend } from '@react-three/fiber'
import * as THREE from 'three'
import { TextureLoader } from 'three'
import { a, useSpring } from '@react-spring/three'
import styles from './Stage.module.scss'
import { useGame } from '../state/GameContext'


const CARD_IMAGE = '/card-back-desat.png'
const COLS = 11
const ROWS = 5
const GAP = 12
const TOTAL_CARDS = 52

import { shaderMaterial } from '@react-three/drei'
import DimLayer from './DimLayer'
import { Phase } from '../state/constants'


const SaturationMaterial = shaderMaterial(
    {
        uMap: null,
        uSaturation: 1.0,
    },
    // vertex shader
    `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
    // fragment shader
    `
    uniform sampler2D uMap;
    uniform float uSaturation;
    varying vec2 vUv;

    void main() {
      vec4 texColor = texture2D(uMap, vUv);
      vec3 gray = vec3(dot(texColor.rgb, vec3(0.299, 0.587, 0.114)));
      vec3 finalColor = mix(gray, texColor.rgb, uSaturation);
      gl_FragColor = vec4(finalColor, texColor.a);
      
    }
  `
)


function screenToWorld(
    x: number,
    y: number,
    z: number,
    camera: THREE.Camera,
    size: { width: number; height: number }
) {
    const ndc = new THREE.Vector3(
        (x / size.width) * 2 - 1,
        -(y / size.height) * 2 + 1,
        0.5
    )
    ndc.unproject(camera)
    const dir = ndc.sub(camera.position).normalize()
    const distance = (z - camera.position.z) / dir.z
    return camera.position.clone().add(dir.multiplyScalar(distance))
}

extend({ SaturationMaterial })


type CardGridProps = {
    clickPoint: THREE.Vector3 | null
    waveTrigger: number
    onWaveTrigger: (point: THREE.Vector3) => void
}
function CardGrid({ clickPoint, waveTrigger, onWaveTrigger }: CardGridProps) {

    const texture = useLoader(TextureLoader, CARD_IMAGE)
    const { size, camera, gl } = useThree()



    const cards = useMemo(() => {
        const visibleHeight = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360)
        const visibleWidth = visibleHeight * (size.width / size.height)
        const aspect = texture.image.height / texture.image.width

        const totalGapX = (COLS + 1) * GAP
        const totalGapY = (ROWS - 1) * GAP

        const cardW_from_width = (visibleWidth - totalGapX) / COLS
        const cardH_from_width = cardW_from_width * aspect
        const gridH_from_width = ROWS * cardH_from_width + totalGapY

        if (gridH_from_width > visibleHeight) {
            const cardH = (visibleHeight - totalGapY) / ROWS
            const cardW = cardH / aspect
            const gridW = COLS * cardW + totalGapX
            const gridH = ROWS * cardH + totalGapY
            const offsetX = -gridW / 2 + cardW / 2 + GAP
            const offsetY = gridH / 2 - cardH / 2

            return Array.from({ length: TOTAL_CARDS }, (_, i) => {
                const r = Math.floor(i / COLS)
                const c = i % COLS
                const x = offsetX + c * (cardW + GAP)
                const y = offsetY - r * (cardH + GAP)
                return { x, y, w: cardW, h: cardH }
            })
        } else {
            const cardW = cardW_from_width
            const cardH = cardH_from_width
            const gridW = COLS * cardW + totalGapX
            const gridH = ROWS * cardH + totalGapY
            const offsetX = -gridW / 2 + cardW / 2 + GAP
            const offsetY = gridH / 2 - cardH / 2

            return Array.from({ length: TOTAL_CARDS }, (_, i) => { //subtract 3 to keep it at 52
                const r = Math.floor(i / COLS)
                const c = i % COLS
                const x = offsetX + c * (cardW + GAP)
                const y = offsetY - r * (cardH + GAP)
                return { x, y, w: cardW, h: cardH }
            })
        }
    }, [size, camera])

    return (
        <>
            {cards.map((card, idx) => (
                <Card
                    key={idx}
                    cardIndex={idx}
                    position={[card.x, card.y, 0]}
                    width={card.w}
                    height={card.h}
                    // texture={texture}
                    clickPoint={clickPoint}
                    trigger={waveTrigger}
                />
            ))}
        </>
    )
}

type StageProps = {
    clickPoint: THREE.Vector3 | null
    waveTrigger: number
    onWaveTrigger: (point: THREE.Vector3) => void
}
export default function Stage({ clickPoint, waveTrigger, onWaveTrigger }: StageProps) {

    const { busy, phase } = useGame()

    return (
        <div className={styles.stageWrapper}>
            <Canvas
                dpr={[1, 2]}
                camera={{ position: [0, 0, 800], fov: 95 }}
                // style={{ background: '#111' }}
            >
                <DimLayer visible={phase === Phase.WinnerDeclared || phase === Phase.Done } />
                <CardGrid 
                clickPoint={clickPoint}
                waveTrigger={waveTrigger}
                onWaveTrigger={onWaveTrigger}/>

            </Canvas>
        </div>
    )
}