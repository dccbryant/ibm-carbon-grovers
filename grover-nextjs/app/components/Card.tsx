'use client'

import { a, useSpring, useSpringValue, to } from '@react-spring/three'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useGame } from '../state/GameContext'
import { Phase } from '../state/constants'
import fragmentShader from '../shaders/cardBackFrag'

function probabilityToOffset(prob: number): number {
    // const base = Math.sqrt(prob)
    // const scale = 0.66 // tune to your liking
    // return base * scale

    const p1 = 1 / 100;
    const p2 = 1 / 40; //standard 50% = 1/52

    if (prob <= 0) return 0;
    if (prob >= 1) return 1;

    if (prob <= p1) {
        // curve between (0,0) and (p1, p1)
        const t = prob / p1;
        const gamma = 1.2; // >1 = steeper drop near 0
        return p1 * Math.pow(t, gamma);
    } else if (prob <= p2) {
        // curve between (p1, p1) and (p2, 0.5)
        const t = (prob - p1) / (p2 - p1);
        const gamma = 0.8; // <1 = bend upward
        return p1 + (0.5 - p1) * Math.pow(t, gamma);
    } else {
        // curve between (p2, 0.5) and (1, 1)
        const t = (prob - p2) / (1 - p2);
        const gamma = 1.2; // >1 = faster rise
        return 0.5 + 0.5 * Math.pow(t, gamma);
    }
}





//helper function, 
//TODO fix this so that it shuffles instead of hardcoding the index (maybe a table that shuffle sorts)
function indexToCardName(index: number): string {
    const suits = ['h', 'c', 's', 'd']
    const suit = suits[Math.floor(index / 13)]
    const rank = (index % 13) + 1 // 1 = Ace, 13 = King
    return `${rank}_${suit}` // e.g., "1_c"
}


type CardProps = {
    cardIndex: number
    position: [number, number, number]
    width: number
    height: number
    // texture: THREE.Texture
    clickPoint: THREE.Vector3 | null
    trigger: number
}

const BASE_DELAY = 100
const PER_CARD_DELAY = 50
const MIN_DURATION = 400
const DURATION_RANGE = 300
const CARD_COUNT = 52

// Export only the max_deal by computing what it can be
export const MAX_DEAL_TIME_MS =
    BASE_DELAY + PER_CARD_DELAY * (CARD_COUNT - 1) + MIN_DURATION + DURATION_RANGE


export default function Card({
    cardIndex, position, width, height, clickPoint, trigger
}: CardProps) {



    const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`


    const materialRef = useRef<THREE.ShaderMaterial | null>(null)
    const { sweepData, deck, deal, phase, turn, classicalGuess, flippedQueen, setQueenIndex, queenIndex } = useGame()
    const { size, camera } = useThree()

    const backTexture = useLoader(THREE.TextureLoader, '/card-back-desat.png')
    const waveOverlayTexture = useLoader(THREE.TextureLoader, '/card-back-sat.png')
    const trueCardIndex = deck[cardIndex]
    const fallbackCardIndex = typeof trueCardIndex === 'number' ? trueCardIndex : 0
    const frontTexture = useLoader(THREE.TextureLoader, `/cards/${indexToCardName(fallbackCardIndex)}.png`)

    const isVictoryQueen = ((phase === Phase.WinnerDeclared) || (phase === Phase.Done)) && cardIndex === queenIndex
    // const figmaLeft = 2.62
    // const figmaTop = 357.66

    // const screenTarget = screenToWorld(figmaLeft, figmaTop)
    const victoryX = -700;
    const victoryY = 60.



    useEffect(() => {
        rotXWave.start({ from: 0, to: 0, delay: 1000 })
        rotYWave.start({ from: 0, to: 0, delay: 1000 })
        rotZWave.start({ from: 0, to: 0, delay: 1000 })
    }, [deal])



    const baseZ = 0
    const victoryZ = 30 //this was just randomly picked
    const targetX = isVictoryQueen ? victoryX : position[0]
    const targetY = isVictoryQueen ? victoryY : position[1]
    const targetZ = isVictoryQueen ? victoryZ : baseZ;
    const targetScale = isVictoryQueen ? 1.5 : 1



    const flipped = isVictoryQueen || cardIndex === classicalGuess || cardIndex === flippedQueen

    const handleClick =
        phase === Phase.SelectingQueen
            ? () => setQueenIndex(cardIndex)
            : undefined

    const lastAppliedDeal = useRef<number>(0)

    const [posSpring, posApi] = useSpring(() => ({
        position
    }))

    const [scaleSpring, scaleApi] = useSpring(() => ({
        scale: [1, 1, 1]
    }))


    const [hovered, setHovered] = useState(false)
    useEffect(() => {
        if (hovered && phase === Phase.SelectingQueen) {
            document.body.style.cursor = 'pointer'
        } else {
            document.body.style.cursor = 'default'
        }

        return () => {
            document.body.style.cursor = 'default'
        }
    }, [hovered, phase])



    const rotXDeal = useSpringValue(0)
    const rotYDeal = useSpringValue(0)
    const rotZDeal = useSpringValue(0)

    const mass = 1;
    const friction = 6;
    const tension = 1000;

    const cardId = deck[cardIndex] // actual card at this grid position
    const quantumTurn = Math.min(Math.floor((turn) / 2), 6)//todo should i share this code?
    // At the uniform superposition (turn 0) every card has the same theoretical
    // probability of 1/52. Using the sampled distribution here makes shot noise
    // show up as visibly different blue levels across the deck, so substitute the
    // exact uniform value before mapping to an offset.
    const rawProb = sweepData?.[quantumTurn]?.distribution?.[cardIndex] ?? 0
    const prob = quantumTurn === 0 ? 1 / 52 : rawProb
    const offset = probabilityToOffset(prob)
    // console.log("cardIndex:", cardIndex, ", prob:", prob, "offset:", offset)
    const offsetSpring = useSpringValue(0, {
        config: { mass: 1, tension: 120, friction: 5 },
    })


    const rotXWave = useSpringValue(0, {
        config: { mass, tension: tension, friction },
    })
    const rotYWave = useSpringValue(0, {
        config: { mass, tension, friction },
    })
    const rotZWave = useSpringValue(0, {
        config: { mass: 1, tension, friction },
    })

    //the deal effect
    useEffect(() => {
        if (deal === 0) {
            // Initial mount: snap into grid, no animation
            posApi.set({ position })
            rotZDeal.set(0)
            return
        }


        //prevents the repeated deal, man react blows
        if (deal === lastAppliedDeal.current) {
            return
        }

        lastAppliedDeal.current = deal

        // Randomized deal params
        const jitterX = (Math.random() - 0.5) * 10
        const startY = 1100
        const startX = jitterX
        const delay = Math.random() * BASE_DELAY + PER_CARD_DELAY * cardIndex
        const startRot = Math.random() * 2 - 1

        // Animate position back onto stage
        posApi.set({ position: [startX, startY, 0] })
        posApi.start({
            to: { position },
            config: {
                duration: MIN_DURATION + Math.random() * DURATION_RANGE,
                easing: t => 1 - (1 - t) ** 2,
            },
            delay,
            immediate: false,
        })

        // Animate rotation with the SAME delay
        rotZDeal.set(startRot)
        rotZDeal.start({
            to: 0,
            delay,
        })
    }, [deal, posApi, position, rotZDeal])


    useEffect(() => {
        posApi.start({
            to: { position: [targetX, targetY, targetZ] },
            config: { mass: 1, tension: 300, friction: 30 }
        })
    }, [targetX, targetY, targetZ])


    useEffect(() => {
        scaleApi.start({
            scale: [targetScale, targetScale, targetScale],
            config: { mass: 1, tension: 220, friction: 20 }
        })
    }, [targetScale])


    useEffect(() => {
        if (!clickPoint) return

        const dx = position[0] - clickPoint.x
        const dy = position[1] - clickPoint.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        const delay = dist * 0.15

        const axis = new THREE.Vector3(-dy, dx, 0).normalize()
        const angle = (1 / (dist + 1) + 1) * 0.05
        const qFrom = new THREE.Quaternion().setFromAxisAngle(axis, angle)
        const euler = new THREE.Euler().setFromQuaternion(qFrom)

        rotXWave.stop()
        rotYWave.stop()
        rotZWave.stop()


        rotXWave.start({ from: euler.x, to: 0, delay })
        rotYWave.start({ from: euler.y, to: 0, delay })
        rotZWave.start({ from: euler.z, to: 0, delay })
    }, [clickPoint, trigger])

    const rotYFlip = useSpringValue(0, { config: { mass: 1, tension: 300, friction: 20 } })

    useEffect(() => {
        rotYFlip.start({ to: flipped ? Math.PI : 0 })
    }, [flipped])

    //the probability animating effect (spring)
    useEffect(() => {
        const offset = probabilityToOffset(prob)
        offsetSpring.start(offset)
    }, [prob])



    const combinedRotation = to(
        [
            rotXDeal, rotXWave,
            rotYDeal, rotYWave, rotYFlip,  // include flip here
            rotZDeal, rotZWave,
        ],
        (sx, wx, sy, wy, fy, sz, wz) => [
            sx + wx,
            sy + wy + fy,
            sz + wz,
        ]
    )

    useFrame(({ clock }) => {
        //this makes the quantum probability more visible
        if (materialRef.current) {
            materialRef.current.uniforms.uTime.value = clock.getElapsedTime() + cardIndex;
            materialRef.current.uniforms.uOffset.value = offsetSpring.get();
            // materialRef.current.uniforms.uFrequencyTime.value = turn * 10 * prob;
            // materialRef.current.uniforms.uGradient.value = .5/(prob*10+1);
        }

    })

    //helper function
    function screenToWorld(xPx: number, yPx: number): THREE.Vector3 {
        const xNDC = (xPx / size.width) * 2 - 1
        const yNDC = -(yPx / size.height) * 2 + 1 // flip Y
        const vector = new THREE.Vector3(xNDC, yNDC, 0.5) // z = 0.5 = mid-depth
        vector.unproject(camera)
        return vector
    }

    const uniforms = useMemo(() => ({
        uTime: { value: 0 },
        uFrequency: { value: 3 },
        uFrequencyTime: { value: 1.5 },
        uOffset: { value: offset },
        uAmplitude: { value: 0.05 },
        uGradient: { value: .2 },
        uOscFreq: { value: 0.0 },
        uTurn: { value: 0 },
        uProbability: { value: 0 },
        uGrayTexture: { value: backTexture },
        uBlueTexture: { value: waveOverlayTexture },
    }), [])

    return (
        <a.group position={posSpring.position} scale={scaleSpring.scale}>
            <a.group rotation={combinedRotation}
                onClick={handleClick}
                onPointerOver={() => setHovered(true)}
                onPointerOut={() => setHovered(false)}
            >
                {/* Front face */}
                <a.mesh rotation-y={Math.PI}>
                    <planeGeometry args={[width, height]} />
                    <meshBasicMaterial map={frontTexture} side={THREE.FrontSide} transparent />
                </a.mesh>

                {/* Back face, rotated 180° around Y so it faces opposite */}
                <a.mesh>
                    <planeGeometry args={[width, height]} />
                    <shaderMaterial
                        vertexShader={vertexShader}
                        fragmentShader={fragmentShader}
                        uniforms={uniforms}
                        side={THREE.FrontSide}
                        transparent
                        ref={materialRef}
                    />
                </a.mesh>
            </a.group>
        </a.group>
    )
}
