import { useState } from "react";
import type { Card, AsteroidCard } from "./types";
import basicDeck from "./components/basicDeck";
import asteroidDeck from "./components/asteroidDeck";
import DescriptionBox from "./components/DescriptionBox";
import MessageBox from "./components/MessageBox";
import DebuggerBox from "./components/DebuggerBox";
import CardBox from "./components/CardBox";
import AsteroidBox from "./components/AsteroidBox";
import JourneyMap from "./components/JourneyMap";

export default function App() {
  const [drawPile, setDrawPile] = useState<Card[]>(basicDeck);
  const [hand, setHand] = useState<Card[]>([]);
  const [discardPile, setDiscardPile] = useState<Card[]>([]);
  const [asteroidDrawPile, setAsteroidDrawPile] = useState<AsteroidCard[]>(asteroidDeck);
  const [asteroidHand, setAsteroidHand] = useState<AsteroidCard[]>([]);
  const [asteroidDiscardPile, setAsteroidDiscardPile] = useState<AsteroidCard[]>([]);
  const [description, setDescription] = useState("");
  const [mana, setMana] = useState(3);
  const [ore, setOre] = useState(50);
  const [life, setLife] = useState(50);
  const [shield, setShield] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [disabled, setDisabled] = useState(false);
  const [initialized, setInitialized] = useState(false);

  function shuffleCards<T>(cards: T[]): T[] {
    const shuffled = [...cards];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  function refillDrawPileIfNeeded(
    currentDrawPile: Card[],
    currentDiscardPile: Card[]
  ): { draw: Card[]; discard: Card[] } {
    if (currentDrawPile.length > 0) {
      console.log("there are still cards in the draw pile");
      return { draw: currentDrawPile, discard: currentDiscardPile };
    }
    // if (currentDiscardPile.length === 0) {
    //   console.log("discard pile is empty, cannot refill draw pile");
    //   return { draw: currentDrawPile, discard: currentDiscardPile };
    // }
    console.log("shuffle discard pile");
    return { draw: shuffleCards(currentDiscardPile), discard: [] };
  }

  function drawOneCard(
    currentDrawPile: Card[],
    currentDiscardPile: Card[]
  ): { card?: Card; draw: Card[]; discard: Card[] } {
    // const replenished = refillDrawPileIfNeeded(currentDrawPile, currentDiscardPile);
    // // TODO I belive there is a bug here
    // if (replenished.draw.length === 0) {
    //   return {
    //     card: undefined,
    //     draw: replenished.draw,
    //     discard: replenished.discard
    //   };
    // }

    return {
      // card: replenished.draw[0],
      // draw: replenished.draw.slice(1),
      // discard: replenished.discard
      card: currentDrawPile[0],
      draw: currentDrawPile.slice(1),
      discard: currentDiscardPile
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
    if (!initialized) {
      start();
      setInitialized(true);
      return;
    }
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
    setInitialized(true);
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
      setShield(newShield - damage);
    } else {
      setShield(0);
    }
  };

  async function play({ content, pos }: { content?: Card; pos: string }) {
    if (!initialized) {
      start();
      setInitialized(true);
      return;
    }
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

        newMana = newMana - 1;
        const newHistory = [...history];
        newHistory.push("Mana -1, ");
        newHistory.push(`Mana: ${newMana}, `);
        setHistory(newHistory);
      }
    } else {
      for (let i = 0; i < 4; i += 1) {  
        //TODO
        //if there are cards in draw card, draw one and add to hand, else, 
        // shuffle discard pile to draw pile and draw one
        if (newDrawPile.length === 0 && newDiscardPile.length > 0) {
          
          newDrawPile = shuffleCards(newDiscardPile);
          newDiscardPile = [];
        }
        if (newDrawPile.length === 0 && newDiscardPile.length === 0) {
          break; // No more cards to draw
        }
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
      await timeout(3000);
      asteroidTurn(newShield);
      // after asteroid turn, discard current hand then shuffle before drawing a fresh hand
      if (newHand.length > 0) {
        newDiscardPile.push(...newHand);
      }
      // combine remaining draw pile and discard, shuffle them to randomize order
      // const combinedPile = [...newDrawPile, ...newDiscardPile];
      // console.log("mana shuffle");
      // newDrawPile = shuffleCards(combinedPile);
      // newDiscardPile = [];

      const freshHand: Card[] = [];
      for (let i = 0; i < 4; i += 1) {
        if (newDrawPile.length === 0 && newDiscardPile.length > 0) {
          
          newDrawPile = shuffleCards(newDiscardPile);
          newDiscardPile = [];
        }
        if (newDrawPile.length === 0 && newDiscardPile.length === 0) {
          break; // No more cards to draw
        }
        const drawResult = drawOneCard(newDrawPile, newDiscardPile);
        newDrawPile = drawResult.draw;
        newDiscardPile = drawResult.discard;
        if (drawResult.card) {
          freshHand.push(drawResult.card);
        }
      }
      // refill is handled by drawOneCard calls; avoid double-calling here
      setDrawPile(newDrawPile);
      setHand(freshHand);
      setDiscardPile(newDiscardPile);
      setDisabled(false);
    }
    setMana(newMana);
  }

  return (
    <div className="App">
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
          Remaining to substract <b>{ore}</b>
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

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center"
        }}
      >
        <CardBox
          content={hand[0]}
          pos="0"
          setDescription={setDescription}
          playCard={play}
          disabled={disabled}
        />
        <CardBox
          content={hand[1]}
          pos="1"
          setDescription={setDescription}
          playCard={play}
          disabled={disabled}
        />
        <CardBox
          content={hand[2]}
          pos="2"
          setDescription={setDescription}
          playCard={play}
          disabled={disabled}
        />
        <CardBox
          content={hand[3]}
          pos="3"
          setDescription={setDescription}
          playCard={play}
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
          <b>{mana}</b> | Life-support Integrity, Fuel & Endurance (LIFE) ❤️ <b>{life}</b> | Shield{" "} 🛡️
          <b>{shield}</b>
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
        <button className="playCardButton" onClick={() => play({ pos: "0" })}>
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
