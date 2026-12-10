import { useRef, useState } from "react";
import type { Card, AsteroidCard } from "./types";
import basicDeck from "./components/basicDeck";
import asteroidDeck from "./components/asteroidDeck";
import DescriptionBox from "./components/DescriptionBox";
import MessageBox from "./components/MessageBox";
import DebuggerBox from "./components/DebuggerBox";
import CardBox from "./components/CardBox";
import AsteroidBox from "./components/AsteroidBox";
import JourneyMap from "./components/JourneyMap";
import AllDisplay from "./components/AllDisplay";
import { navigateToScreen, useScreenRoute } from "./routing";

type StatKey = "mana" | "life" | "shield" | "ore";
type StatFloat = {
  id: number;
  stat: StatKey;
  amount: number;
};

function shuffleCards<T>(cards: T[]): T[] {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function createInitialPiles() {
  const cards = shuffleCards(basicDeck);
  const asteroids = shuffleCards(asteroidDeck);
  return {
    drawPile: cards.slice(4),
    hand: cards.slice(0, 4),
    asteroidDrawPile: asteroids.slice(1),
    asteroidHand: asteroids.slice(0, 1)
  };
}

export default function App() {
  const screen = useScreenRoute();
  const [initialPiles] = useState(createInitialPiles);
  const [drawPile, setDrawPile] = useState<Card[]>(initialPiles.drawPile);
  const [hand, setHand] = useState<Card[]>(initialPiles.hand);
  const [discardPile, setDiscardPile] = useState<Card[]>([]);
  const [asteroidDrawPile, setAsteroidDrawPile] = useState<AsteroidCard[]>(initialPiles.asteroidDrawPile);
  const [asteroidHand, setAsteroidHand] = useState<AsteroidCard[]>(initialPiles.asteroidHand);
  const [asteroidDiscardPile, setAsteroidDiscardPile] = useState<AsteroidCard[]>([]);
  const [description, setDescription] = useState("");
  const [mana, setMana] = useState(3);
  const [ore, setOre] = useState(50);
  const [life, setLife] = useState(50);
  const [shield, setShield] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [disabled, setDisabled] = useState(false);
  const [statFloats, setStatFloats] = useState<StatFloat[]>([]);
  const statFloatId = useRef(0);

  function showStatFloat(stat: StatKey, amount: number) {
    if (amount === 0) return;

    statFloatId.current += 1;
    setStatFloats((current) => [
      ...current,
      { id: statFloatId.current, stat, amount }
    ]);
  }

  function removeStatFloat(id: number) {
    setStatFloats((current) => current.filter((float) => float.id !== id));
  }

  function renderStatValue(stat: StatKey, value: number) {
    return (
      <span className="statValue">
        <b>{value}</b>
        {statFloats
          .filter((float) => float.stat === stat)
          .map((float) => (
            <span
              key={float.id}
              className={`statFloat ${float.amount > 0 ? "statFloatGain" : "statFloatLoss"}`}
              onAnimationEnd={() => removeStatFloat(float.id)}
            >
              {float.amount > 0 ? "+" : ""}
              {float.amount}
            </span>
          ))}
      </span>
    );
  }

  function refillDrawPileIfNeeded(
    currentDrawPile: Card[],
    currentDiscardPile: Card[]
  ): { draw: Card[]; discard: Card[] } {
    if (currentDrawPile.length > 0) {
      console.log("there are still cards in the draw pile");
      return { draw: currentDrawPile, discard: currentDiscardPile };
    }
    console.log("shuffle discard pile");
    return { draw: shuffleCards(currentDiscardPile), discard: [] };
  }

  function drawOneCard(
    currentDrawPile: Card[],
    currentDiscardPile: Card[]
  ): { card?: Card; draw: Card[]; discard: Card[] } {
    const replenished = refillDrawPileIfNeeded(currentDrawPile, currentDiscardPile);

    return {
      card: replenished.draw[0],
      draw: replenished.draw.slice(1),
      discard: replenished.discard
    };
  }

  function applyCardEffect(
    content: Card | undefined,
    currentMana: number,
    currentShield: number,
    currentOre: number
  ): { nextMana: number; nextShield: number; nextOre: number } {
    let nextMana = currentMana;
    let nextShield = currentShield;
    let nextOre = currentOre;

    if (content !== undefined && content.action === "attack") {
      nextOre = currentOre - content.quantity;
    }
    if (content !== undefined && content.action === "defense") {
      nextShield = currentShield + content.quantity;
    }
    if (content !== undefined && content.action === "mana") {
      nextMana = currentMana + content.quantity;
    }

    return { nextMana, nextShield, nextOre };
  }

  function timeout(delay: number) {
    return new Promise((res) => setTimeout(res, delay));
  }

  function drawCards() {
    let newDrawPile = [...drawPile];
    let newDiscardPile = [...discardPile];
    const newHand: Card[] = [];

    // move current hand to discard
    if (hand.length > 0) {
      newDiscardPile.push(...hand);
    }

    // draw up to 4 cards
    for (let i = 0; i < 4; i += 1) {
      const drawResult = drawOneCard(newDrawPile, newDiscardPile);
      newDrawPile = drawResult.draw;
      newDiscardPile = drawResult.discard;
      if (drawResult.card) {
        newHand.push(drawResult.card);
      }
    }

    // refill is handled by drawOneCard calls; avoid double-calling here

    setDrawPile(newDrawPile);
    setDiscardPile(newDiscardPile);
    setHand(newHand);
  }

  function start() {
    // shuffle main draw pile
    let newDrawPile = shuffleCards([...drawPile]);
    let newDiscardPile: Card[] = [];
    const newHand: Card[] = [];

    // draw initial player hand (up to 4)
    for (let i = 0; i < 4; i += 1) {
      const drawResult = drawOneCard(newDrawPile, newDiscardPile);
      newDrawPile = drawResult.draw;
      newDiscardPile = drawResult.discard;
      if (drawResult.card) newHand.push(drawResult.card);
    }

    // shuffle and draw initial asteroid hand (1 card)
    const newAsteroidDrawPile = shuffleCards([...asteroidDrawPile]);
    const newAsteroidHand: AsteroidCard[] = [];
    if (newAsteroidDrawPile.length > 0) {
      newAsteroidHand.push(newAsteroidDrawPile[0]);
      newAsteroidDrawPile.splice(0, 1);
    }

    // reset discard piles and set state
    setDrawPile(newDrawPile);
    setDiscardPile(newDiscardPile);
    setHand(newHand);

    setAsteroidDrawPile(newAsteroidDrawPile);
    setAsteroidHand(newAsteroidHand);
    setAsteroidDiscardPile([]);
  }


  const asteroidTurn = (newShield: number) => {
    let damage = 0;
    if (asteroidHand.length > 0 && asteroidHand[0]) {
      damage = asteroidHand[0].actions[0].quantity;
      let totalDamage: number;
      let thisLife: number;
      if (damage - newShield > 0) {
        totalDamage = damage - newShield;
        thisLife = life - totalDamage;
        showStatFloat("life", -totalDamage);
        setLife(thisLife);
      }
    }
    const newAsteroidDrawPile = [...asteroidDrawPile];
    const newAsteroidHand = [...asteroidHand];
    const newAsteroidDiscardPile = [...asteroidDiscardPile];
    newAsteroidDrawPile.sort(() => 0.5 - Math.random());
    if (newAsteroidHand[0] !== undefined)
      newAsteroidDiscardPile.push(newAsteroidHand[0]);
    setAsteroidDiscardPile(newAsteroidDiscardPile);
    newAsteroidHand.splice(0, 1);
    newAsteroidHand.push(newAsteroidDrawPile[0]);
    setAsteroidHand(newAsteroidHand);
    newAsteroidDrawPile.splice(0, 1);
    setAsteroidDrawPile(newAsteroidDrawPile);
    if (newShield - damage >= 0) {
      showStatFloat("shield", -damage);
      setShield(newShield - damage);
    } else {
      showStatFloat("shield", -newShield);
      setShield(0);
    }
  };

  async function playCard({ content, pos }: { content?: Card; pos: string }) {
    const effectResult = applyCardEffect(content, mana, shield, ore);
    let newMana = effectResult.nextMana;
    const newShield = effectResult.nextShield;
    const newOre = effectResult.nextOre;

    let newDrawPile = [...drawPile];
    const newHand = [...hand];
    let newDiscardPile = [...discardPile];

    if (newHand.length > 0) {
      const index = newHand.findIndex((x) => x.id === content?.id);
      if (index !== -1) {
        newDiscardPile.push(newHand[index]);

        const drawResult = drawOneCard(newDrawPile, newDiscardPile);
        newDrawPile = drawResult.draw;
        newDiscardPile = drawResult.discard;
        if (drawResult.card) {
          newHand.splice(index, 1, drawResult.card);
        } else {
          newHand.splice(index, 1);
        }

        if (content?.action === "mana") {
          showStatFloat("mana", content.quantity);
        }
        if (content?.action === "defense") {
          showStatFloat("shield", content.quantity);
        }
        if (content?.action === "attack") {
          showStatFloat("ore", -content.quantity);
        }

        newMana = newMana - 1;
        showStatFloat("mana", -1);
        const newHistory = [...history];
        newHistory.push("Mana -1, ");
        newHistory.push(`Mana: ${newMana}, `);
        setHistory(newHistory);
      }
    } else {
      for (let i = 0; i < 4; i += 1) {
        const drawResult = drawOneCard(newDrawPile, newDiscardPile);
        newDrawPile = drawResult.draw;
        newDiscardPile = drawResult.discard;
        if (drawResult.card) {
          newHand.push(drawResult.card);
        }
      }
      asteroidTurn(newShield);
    }

    // const replenished = refillDrawPileIfNeeded(newDrawPile, newDiscardPile);
    // newDrawPile = replenished.draw;
    // newDiscardPile = replenished.discard;

    setDrawPile(newDrawPile);
    setHand(newHand);
    setDiscardPile(newDiscardPile);
    setOre(newOre);
    setShield(newShield);

    const posIndex = parseInt(pos, 10);
    if (newHand[posIndex]) {
      setDescription(newHand[posIndex].description);
    }

    if (newMana === 0) {
      newMana = 3;
      setDisabled(true);
      setMana(0);

      // after asteroid turn, discard current hand then shuffle before drawing a fresh hand
      if (newHand.length > 0) {
        newDiscardPile.push(...newHand);
      }
      // combine remaining draw pile and discard, shuffle them to randomize order
      // const combinedPile = [...newDrawPile, ...newDiscardPile];
      // console.log("mana shuffle");
      // newDrawPile = shuffleCards(combinedPile);
      // newDiscardPile = [];

      setHand([]);
      await timeout(6000);
      asteroidTurn(newShield);

      const freshHand: Card[] = [];
      for (let i = 0; i < 4; i += 1) {
        const drawResult = drawOneCard(newDrawPile, newDiscardPile);
        newDrawPile = drawResult.draw;
        newDiscardPile = drawResult.discard;
        if (drawResult.card) {
          freshHand.push(drawResult.card);
        }
      }
      //TODO: here is where the last drawOneCard may have left 
      // the draw pile empty, so we need to refill it if needed 
      // before setting state

      //TODO: refactor this to avoid double-calling refillDrawPileIfNeeded, 
      // which is already called in drawOneCard
      // refill is handled by drawOneCard calls; avoid double-calling here
      const replenished = refillDrawPileIfNeeded(newDrawPile, newDiscardPile);
      newDrawPile = replenished.draw;
      newDiscardPile = replenished.discard;
      console.log(newDrawPile)
      setDrawPile(newDrawPile);
      setHand(freshHand);
      setDiscardPile(newDiscardPile);
      setDisabled(false);
    }
    setMana(newMana);
  }

  if (screen === "main") {
    return <AllDisplay onStartMining={() => navigateToScreen("game")} />;
  }

  return (
    <div className="App">
      <nav className="gameNavigation" aria-label="Game navigation">
        <button
          className="backToMainButton"
          type="button"
          onClick={() => navigateToScreen("main")}
        >
          <span aria-hidden="true">← </span>Back to main
        </button>
      </nav>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center"
        }}
      >
        {mana} {shield}
        <MessageBox history={history} />
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center"
        }}
      >
        <AsteroidBox
          content={asteroidHand[0]}
          pos="0"
          setDescription={setDescription}
        />
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center"
        }}
      >
        <p>
          Remaining to substract {renderStatValue("ore", ore)}
        </p>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center"
        }}
      >
        <DescriptionBox description={description} />
      </div>

      <div className="miningHand">
        <CardBox
          content={hand[0]}
          pos="0"
          setDescription={setDescription}
          playCard={playCard}
          disabled={disabled}
        />
        <CardBox
          content={hand[1]}
          pos="1"
          setDescription={setDescription}
          playCard={playCard}
          disabled={disabled}
        />
        <CardBox
          content={hand[2]}
          pos="2"
          setDescription={setDescription}
          playCard={playCard}
          disabled={disabled}
        />
        <CardBox
          content={hand[3]}
          pos="3"
          setDescription={setDescription}
          playCard={playCard}
          disabled={disabled}
        />
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center"
        }}
      >
        <p>
          <span
            onMouseEnter={() =>
              setDescription("Manufacturing Actions in Network of Assets")
            }
            onMouseLeave={() => setDescription("")}
          >
            Mana{" "} ⚡
          </span>
          {renderStatValue("mana", mana)} | Life-support Integrity, Fuel & Endurance (LIFE) ❤️ {renderStatValue("life", life)} | Shield{" "} 🛡️
          {renderStatValue("shield", shield)}
        </p>
      </div>
      <h1> {"\n "}</h1>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center"
        }}
      >
        <DebuggerBox title="A Draw Pile" cards={asteroidDrawPile} />
        <DebuggerBox title="A Hand" cards={asteroidHand} />
        <DebuggerBox title="A Discard Pile" cards={asteroidDiscardPile} />
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center"
        }}
      >
        <DebuggerBox title="Draw Pile" cards={drawPile} />
        <DebuggerBox title="Hand" cards={hand} />
        <DebuggerBox title="Discard Pile" cards={discardPile} />
      </div>
      <div>
        <button className="startButton" onClick={start}>
          Start game{" "}
        </button>
        <button className="playCardButton" onClick={() => playCard({ pos: "0" })}>
          Play card{" "}
        </button>
        <button className="nextButton" onClick={drawCards}>
          Next{" "}
        </button>
      </div>
      <JourneyMap />
    </div>
  );
}
