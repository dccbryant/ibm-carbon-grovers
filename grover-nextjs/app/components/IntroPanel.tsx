import styles from './IntroPanel.module.scss'

export default function IntroPanel() {
    return (
        <div className={styles.panel}>
            <div className={styles.title}>Classical vs Quantum Search</div>

            <div className={styles.description}>

                Classical and quantum algorithms compete to find the hidden Queen of Hearts in a shuffled card pack. <br/><br/>
                The classical algorithm examines one card at a time, needing an average of N/2 steps to find the Queen. <br/><br/>
                The quantum algorithm (&apos;Grovers&apos;) exploits quantum superposition and amplitude amplification, increasing the probability of measuring the correct card with each iteration. It finds the Queen in roughly √N steps <br/><br/>

            </div>
        </div>
    )
}
