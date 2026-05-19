import { useSpring, a } from '@react-spring/three'

type Props = {
  visible: boolean
}

export default function DimLayer({ visible }: Props) {
  const { opacity } = useSpring({
    opacity: visible ? 0.8 : 0,
    config: { tension: 180, friction: 24 },
  })

  return (
    <a.mesh position={[0, 0, 15]}>
      <planeGeometry args={[10000, 10000]} />
      <a.meshBasicMaterial color="#121619" transparent opacity={opacity} />
    </a.mesh>
  )
}
