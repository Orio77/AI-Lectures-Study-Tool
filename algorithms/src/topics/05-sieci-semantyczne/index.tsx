import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { TopicModule, Step } from '../../sim/types';
import { Tex } from '../../sim/Tex';
import { Legend } from '../../sim/primitives/Legend';
import {
  SemanticNode,
  type SemanticNodeStatus,
  type SemanticProperty,
} from '../../sim/primitives/SemanticNode';
import {
  RelationEdge,
  SemanticArrowDefs,
  type SemanticRelation,
} from '../../sim/primitives/RelationEdge';

// ═════════════════════════════════════════════════════════════════════════
// WSPÓLNY PRZYKŁAD TAKSONOMII ZWIERZĄT (Scenariusze 1–3)
// ─────────────────────────────────────────────────────────────────────────
// Te same węzły i krawędzie we wszystkich trzech pierwszych scenariuszach —
// różni się tylko podświetlenie, widoczność atrybutów i narracja.
// Węzły: Animal → Mammal → Dog → Fido (łańcuch is-a + instance)
//         Dog → Paw (has-part)
// ═════════════════════════════════════════════════════════════════════════

type TaxNodeId = 'Animal' | 'Mammal' | 'Dog' | 'Fido' | 'Paw';

const TAX_POS: Record<TaxNodeId, { x: number; y: number }> = {
  Animal: { x: 200, y: 55 },
  Mammal: { x: 200, y: 130 },
  Dog: { x: 200, y: 210 },
  Fido: { x: 200, y: 290 },
  Paw: { x: 380, y: 210 },
};

type TaxEdgeId = 'Mammal-Animal' | 'Dog-Mammal' | 'Fido-Dog' | 'Dog-Paw';

const TAX_EDGES: Array<{
  id: TaxEdgeId;
  from: TaxNodeId;
  to: TaxNodeId;
  relation: SemanticRelation;
}> = [
  { id: 'Mammal-Animal', from: 'Mammal', to: 'Animal', relation: 'is-a' },
  { id: 'Dog-Mammal', from: 'Dog', to: 'Mammal', relation: 'is-a' },
  { id: 'Fido-Dog', from: 'Fido', to: 'Dog', relation: 'instance' },
  { id: 'Dog-Paw', from: 'Dog', to: 'Paw', relation: 'has-part' },
];

interface TaxNodeVisual {
  visible: boolean;
  status: SemanticNodeStatus;
  kind: 'class' | 'instance' | 'part';
  properties?: SemanticProperty[];
}

interface TaxEdgeVisual {
  visible: boolean;
  active: boolean;
  dim: boolean;
  relation: SemanticRelation;
  labelOverride?: string;
}

interface TaxState {
  nodes: Record<TaxNodeId, TaxNodeVisual>;
  edges: Record<TaxEdgeId, TaxEdgeVisual>;
  title: string;
  callout?: string;
  showWrongEdge?: boolean;
}

function emptyTaxNodes(): Record<TaxNodeId, TaxNodeVisual> {
  return {
    Animal: { visible: false, status: 'idle', kind: 'class' },
    Mammal: { visible: false, status: 'idle', kind: 'class' },
    Dog: { visible: false, status: 'idle', kind: 'class' },
    Fido: { visible: false, status: 'idle', kind: 'instance' },
    Paw: { visible: false, status: 'idle', kind: 'part' },
  };
}

function emptyTaxEdges(): Record<TaxEdgeId, TaxEdgeVisual> {
  const m = {} as Record<TaxEdgeId, TaxEdgeVisual>;
  for (const e of TAX_EDGES) {
    m[e.id] = { visible: false, active: false, dim: false, relation: e.relation };
  }
  return m;
}

function cloneTaxState(s: TaxState): TaxState {
  const nodes = {} as Record<TaxNodeId, TaxNodeVisual>;
  for (const k of Object.keys(s.nodes) as TaxNodeId[]) {
    const n = s.nodes[k];
    nodes[k] = {
      ...n,
      properties: n.properties ? n.properties.map((p) => ({ ...p })) : undefined,
    };
  }
  const edges = {} as Record<TaxEdgeId, TaxEdgeVisual>;
  for (const k of Object.keys(s.edges) as TaxEdgeId[]) {
    edges[k] = { ...s.edges[k] };
  }
  return { ...s, nodes, edges };
}

function renderTaxNetwork(state: TaxState): React.ReactNode {
  return (
    <>
      <SemanticArrowDefs />
      <text x={350} y={22} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        {state.title}
      </text>

      {TAX_EDGES.map((def) => {
        const ev = state.edges[def.id];
        if (!ev.visible) return null;
        const p1 = TAX_POS[def.from];
        const p2 = TAX_POS[def.to];
        return (
          <RelationEdge
            key={def.id}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            relation={ev.relation}
            active={ev.active}
            dim={ev.dim}
            labelOverride={ev.labelOverride}
            labelOffset={def.id === 'Dog-Paw' ? -12 : 0}
          />
        );
      })}

      {state.showWrongEdge && (
        <RelationEdge
          x1={TAX_POS.Fido.x}
          y1={TAX_POS.Fido.y}
          x2={TAX_POS.Paw.x}
          y2={TAX_POS.Paw.y}
          relation="wrong"
          active
          labelOverride="is-a?"
          labelT={0.55}
          labelOffset={14}
        />
      )}

      {(Object.keys(TAX_POS) as TaxNodeId[]).map((id) => {
        const nv = state.nodes[id];
        if (!nv.visible) return null;
        return (
          <SemanticNode
            key={id}
            x={TAX_POS[id].x}
            y={TAX_POS[id].y}
            label={id}
            kind={nv.kind}
            status={nv.status}
            properties={nv.properties}
          />
        );
      })}

      {state.callout && (
        <motion.rect
          x={430}
          y={48}
          width={250}
          height={72}
          rx={6}
          fill="#fffbeb"
          stroke="#f59e0b"
          strokeWidth={1.5}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        />
      )}
      {state.callout && (
        <text x={440} y={68} fontSize={10} fill="#78350f">
          {state.callout.split('\n').map((line, i) => (
            <tspan key={i} x={440} dy={i === 0 ? 0 : 14}>
              {line}
            </tspan>
          ))}
        </text>
      )}

      <Legend
        x={430}
        y={380}
        items={[
          { color: '#2563eb', label: 'is-a (taksonomia)' },
          { color: '#16a34a', label: 'instance (egzemplarz)' },
          { color: '#ea580c', label: 'has-part (część)' },
        ]}
      />
    </>
  );
}

// ─── SCENARIUSZ 1: Struktura podstawowa ─────────────────────────────────────

function buildStructureSteps(): Step<TaxState>[] {
  const steps: Step<TaxState>[] = [];
  const s = (): TaxState =>
    cloneTaxState(steps.length > 0 ? steps[steps.length - 1].state : {
      nodes: emptyTaxNodes(),
      edges: emptyTaxEdges(),
      title: 'Sieć semantyczna — taksonomia zwierząt',
    });

  const push = (state: TaxState, narration: string, caption: string) => {
    steps.push({ state: cloneTaxState(state), narration, caption });
  };

  {
    const st = s();
    st.title = 'Sieć semantyczna — taksonomia zwierząt';
    push(
      st,
      'Sieć semantyczna to graf wiedzy: węzły to pojęcia (koncepty), a krawędzie mają ETYKIETY ' +
        'relacji — nie wystarczy sama strzałka, trzeba wiedzieć CZY to „is-a", „instance" czy ' +
        '„has-part". Zaczynamy od jednego spójnego przykładu: klasyfikacja zwierząt i ich części.',
      'Start',
    );
  }

  {
    const st = s();
    st.nodes.Animal = { visible: true, status: 'active', kind: 'class' };
    push(
      st,
      'Węzeł Animal to koncept (klasa) — reprezentuje kategorię abstrakcyjną, nie konkretne ' +
        'zwierzę. W formalnej definicji sieci G=(V,S,u) to element zbioru wierzchołków V; ' +
        'etykiety relacji będą na krawędziach S.',
      'Węzeł: Animal',
    );
  }

  {
    const st = s();
    st.nodes.Animal = { visible: true, status: 'idle', kind: 'class' };
    st.nodes.Mammal = { visible: true, status: 'active', kind: 'class' };
    st.edges['Mammal-Animal'] = { visible: true, active: true, dim: false, relation: 'is-a' };
    push(
      st,
      'Mammal —is-a→ Animal: ssak JEST RODZAJEM zwierzęcia. Relacja is-a buduje hierarchię ' +
        'klas (taksonomię): właściwości zdefiniowane wyżej mogą być dziedziczone w dół — ' +
        'o tym w następnym scenariuszu.',
      'is-a: Mammal → Animal',
    );
  }

  {
    const st = s();
    for (const id of ['Animal', 'Mammal'] as TaxNodeId[]) {
      st.nodes[id] = { visible: true, status: 'idle', kind: 'class' };
    }
    st.nodes.Dog = { visible: true, status: 'active', kind: 'class' };
    st.edges['Mammal-Animal'] = { visible: true, active: false, dim: false, relation: 'is-a' };
    st.edges['Dog-Mammal'] = { visible: true, active: true, dim: false, relation: 'is-a' };
    push(
      st,
      'Dog —is-a→ Mammal —is-a→ Animal: pies jest ssakiem, ssak jest zwierzęciem. Łańcuch is-a ' +
        'to drzewo (lub DAG) klas — każdy węzeł klasy może mieć wielu potomków, ale typowo ' +
        'jednego rodzica w taksonomii.',
      'is-a: Dog → Mammal',
    );
  }

  {
    const st = s();
    for (const id of ['Animal', 'Mammal', 'Dog'] as TaxNodeId[]) {
      st.nodes[id] = { visible: true, status: 'idle', kind: 'class' };
    }
    st.nodes.Fido = { visible: true, status: 'active', kind: 'instance' };
    st.edges['Mammal-Animal'] = { visible: true, active: false, dim: false, relation: 'is-a' };
    st.edges['Dog-Mammal'] = { visible: true, active: false, dim: false, relation: 'is-a' };
    st.edges['Fido-Dog'] = { visible: true, active: true, dim: false, relation: 'instance' };
    push(
      st,
      'Fido —instance→ Dog: Fido to KONKRETNY egzemplarz klasy Dog, nie kolejna klasa. ' +
        'Relacja instance łączy indywid z typem — „ten pies nazywa się Fido" vs „pies jako gatunek". ' +
        'To NIE to samo co is-a (Fido is-a Dog byłoby błędem semantycznym).',
      'instance: Fido → Dog',
    );
  }

  {
    const st = s();
    for (const id of ['Animal', 'Mammal', 'Dog', 'Fido'] as TaxNodeId[]) {
      st.nodes[id] = {
        visible: true,
        status: 'idle',
        kind: id === 'Fido' ? 'instance' : 'class',
      };
    }
    st.nodes.Paw = { visible: true, status: 'active', kind: 'part' };
    for (const e of TAX_EDGES) {
      st.edges[e.id] = {
        visible: e.id !== 'Dog-Paw',
        active: false,
        dim: false,
        relation: e.relation,
      };
    }
    st.edges['Dog-Paw'] = { visible: true, active: true, dim: false, relation: 'has-part' };
    push(
      st,
      'Paw —has-part← Dog: łapa jest CZĘŚCIĄ psa (meronimia / partonomia). To relacja ' +
        'kompozycyjna, nie taksonomiczna — Paw nie „dziedziczy" po Dog przez is-a, tylko ' +
        'należy do niego jako składnik. Pełna sieć: klasy (is-a), egzemplarz (instance), część (has-part).',
      'has-part: Dog → Paw',
    );
  }

  return steps;
}

// ─── SCENARIUSZ 2: Dziedziczenie przez is-a ────────────────────────────────

function buildInheritanceSteps(): Step<TaxState>[] {
  const steps: Step<TaxState>[] = [];

  const fullVisible = (): TaxState => {
    const nodes = emptyTaxNodes();
    const edges = emptyTaxEdges();
    for (const id of Object.keys(nodes) as TaxNodeId[]) {
      nodes[id] = {
        visible: true,
        status: 'idle',
        kind: id === 'Fido' ? 'instance' : id === 'Paw' ? 'part' : 'class',
      };
    }
    for (const e of TAX_EDGES) {
      edges[e.id] = { visible: true, active: false, dim: false, relation: e.relation };
    }
    return { nodes, edges, title: 'Dziedziczenie właściwości przez is-a' };
  };

  const push = (state: TaxState, narration: string, caption: string) => {
    steps.push({ state: cloneTaxState(state), narration, caption });
  };

  {
    const st = fullVisible();
    st.nodes.Mammal = {
      ...st.nodes.Mammal,
      status: 'active',
      properties: [{ text: 'warm-blooded', source: 'local' }],
    };
    st.edges['Mammal-Animal'].active = true;
    push(
      st,
      'Mammal ma LOKALNĄ właściwość warm-blooded (krew ciepła) — zapisana bezpośrednio przy ' +
        'węźle klasy. W sieci semantycznej atrybuty mogą być przy węzłach lub jako osobne relacje ' +
        '„has-property"; tutaj pokazujemy je jako etykiety przy węzłach dla czytelności.',
      'Mammal: warm-blooded (lokalnie)',
    );
  }

  {
    const st = fullVisible();
    st.nodes.Mammal = {
      ...st.nodes.Mammal,
      properties: [{ text: 'warm-blooded', source: 'local' }],
    };
    st.nodes.Dog = {
      ...st.nodes.Dog,
      status: 'active',
      properties: [{ text: 'warm-blooded', source: 'inherited' }],
    };
    st.edges['Dog-Mammal'].active = true;
    push(
      st,
      'Dog dziedziczy warm-blooded z Mammal wzdłuż is-a — nie trzeba powtarzać atrybutu przy ' +
        'każdej podklasie. Mechanizm: przejdź w górę łańcucha is-a i zbierz właściwości ' +
        'wszystkich przodków. Strzałka ↑ oznacza „odziedziczone", • oznacza „zdefiniowane tutaj".',
      'Dog dziedziczy warm-blooded',
    );
  }

  {
    const st = fullVisible();
    st.nodes.Mammal = {
      ...st.nodes.Mammal,
      properties: [{ text: 'warm-blooded', source: 'local' }],
    };
    st.nodes.Dog = {
      ...st.nodes.Dog,
      status: 'active',
      properties: [
        { text: 'warm-blooded', source: 'inherited' },
        { text: 'barks', source: 'local' },
      ],
    };
    push(
      st,
      'Dog dodaje LOKALNĄ właściwość barks (szczeka) — specyficzną dla psów, nie dla wszystkich ' +
        'ssaków. Dziedziczenie nie blokuje lokalnych rozszerzeń: Dog = odziedziczone warm-blooded ' +
        '+ własne barks. Gdyby Dog miał „overridden" atrybut, oznaczałoby to nadpisanie wartości ' +
        'z rodzica (tu tego nie ma).',
      'Dog: barks (lokalnie)',
    );
  }

  {
    const st = fullVisible();
    st.nodes.Mammal = {
      ...st.nodes.Mammal,
      properties: [{ text: 'warm-blooded', source: 'local' }],
    };
    st.nodes.Dog = {
      ...st.nodes.Dog,
      properties: [
        { text: 'warm-blooded', source: 'inherited' },
        { text: 'barks', source: 'local' },
      ],
    };
    st.nodes.Fido = {
      ...st.nodes.Fido,
      status: 'active',
      properties: [
        { text: 'warm-blooded', source: 'inherited' },
        { text: 'barks', source: 'inherited' },
        { text: 'name=Fido', source: 'local' },
      ],
    };
    st.edges['Fido-Dog'].active = true;
    push(
      st,
      'Fido (instance) dziedzicuje właściwości klasy Dog: warm-blooded i barks idą w dół przez ' +
        'instance, a potem is-a. Fido ma też LOKALNY atrybut name=Fido — tylko dla tego indywidu. ' +
        'Indywid ≠ klasa: Fido nie „jest podklasą" Dog, tylko egzemplarzem.',
      'Fido: name + dziedziczenie',
    );
  }

  {
    const st = fullVisible();
    st.nodes.Paw = { ...st.nodes.Paw, status: 'highlight' };
    st.edges['Dog-Paw'].active = true;
    for (const e of TAX_EDGES) {
      if (e.id !== 'Dog-Paw') st.edges[e.id].dim = true;
    }
    for (const id of ['Animal', 'Mammal', 'Dog', 'Fido'] as TaxNodeId[]) {
      st.nodes[id].status = 'dim';
    }
    st.callout =
      'Paw (has-part) NIE dziedziczy\nwarm-blooded — to część,\nnie podklasa w is-a.';
    push(
      st,
      'Paw NIE dziedziczy warm-blooded — relacja has-part nie uruchamia dziedziczenia taksonomicznego. ' +
        'Łapa jest częścią psa, ale nie jest ssakiem w sensie is-a. Częsta pomyłka: mylenie has-part ' +
        'z is-a („łapa is-a pies" vs „pies has-part łapa"). Dziedziczenie idzie WYŁĄCZNIE wzdłuż is-a ' +
        '(i częściowo instance do klasy).',
      'Paw: brak dziedziczenia is-a',
    );
  }

  return steps;
}

// ─── SCENARIUSZ 3: Kontrast relacji ─────────────────────────────────────────

function buildRelationsSteps(): Step<TaxState>[] {
  const steps: Step<TaxState>[] = [];

  const base = (): TaxState => {
    const st = {
      nodes: emptyTaxNodes(),
      edges: emptyTaxEdges(),
      title: 'is-a vs instance vs has-part',
    };
    for (const id of Object.keys(st.nodes) as TaxNodeId[]) {
      st.nodes[id] = {
        visible: true,
        status: 'idle',
        kind: id === 'Fido' ? 'instance' : id === 'Paw' ? 'part' : 'class',
      };
    }
    for (const e of TAX_EDGES) {
      st.edges[e.id] = { visible: true, active: false, dim: true, relation: e.relation };
    }
    return st;
  };

  const push = (state: TaxState, narration: string, caption: string) => {
    steps.push({ state: cloneTaxState(state), narration, caption });
  };

  {
    const st = base();
    st.edges['Mammal-Animal'].dim = false;
    st.edges['Mammal-Animal'].active = true;
    st.edges['Dog-Mammal'].dim = false;
    st.edges['Dog-Mammal'].active = true;
    st.nodes.Dog.status = 'active';
    st.callout = 'is-a = hierarchia KLAS\n„Dog jest rodzajem Mammal"';
    push(
      st,
      'Relacja is-a (niebieska): hierarchia KLAS — „pies jest rodzajem ssaka". Kierunek: od ' +
        'potomka do rodzica. Transitive: Dog is-a Mammal i Mammal is-a Animal ⇒ Dog is-a Animal. ' +
        'Służy taksonomii i dziedziczeniu właściwości.',
      'is-a: taksonomia klas',
    );
  }

  {
    const st = base();
    st.edges['Fido-Dog'].dim = false;
    st.edges['Fido-Dog'].active = true;
    st.nodes.Fido.status = 'active';
    st.callout = 'instance = INDYWID ↔ TYP\n„Fido jest psem (konkretnym)"';
    push(
      st,
      'Relacja instance (zielona): INDYWID należy do KLASY — „Fido jest psem" (tym konkretnym). ' +
        'Nie tworzy nowej klasy w taksonomii. Fido nie jest podtypem Dog w sensie is-a — to egzemplarz. ' +
        'Zamiana instance na is-a zmieniłaby sens wiedzy (Fido stałby się klasą!).',
      'instance: indywid → klasa',
    );
  }

  {
    const st = base();
    st.edges['Dog-Paw'].dim = false;
    st.edges['Dog-Paw'].active = true;
    st.nodes.Paw.status = 'active';
    st.nodes.Dog.status = 'active';
    st.callout = 'has-part = MERONIMIA\n„Paw jest częścią Dog"';
    push(
      st,
      'Relacja has-part (pomarańczowa): MERONIMIA — część i całość. Paw jest częścią Dog, ale Paw ' +
        'nie „jest psem" (is-a). Has-part nie jest tranzytywne jak is-a w taksonomii: łapa nie jest ' +
        'ssakiem. To osobny wymiar wiedzy obok klasyfikacji.',
      'has-part: część ↔ całość',
    );
  }

  {
    const st = base();
    st.showWrongEdge = true;
    st.nodes.Fido.status = 'error';
    st.nodes.Paw.status = 'error';
    st.callout = 'BŁĄD: Fido is-a Paw?\nIndywid ≠ część ciała!';
    push(
      st,
      'Czerwona krawędź „Fido is-a Paw" to BŁĄD SEMANTYCZNY — relacje NIE SĄ zamienne. Fido to indywid, ' +
        'Paw to część; poprawne: Fido instance Dog oraz Dog has-part Paw. Na egzaminie (exam3 Q5) ' +
        'pamiętaj: więcej typów relacji zwiększa siłę ekspresji sieci, ale każda musi być użyta ' +
        'we właściwym sensie.',
      'Błąd: mieszanie relacji',
    );
  }

  {
    const st = base();
    for (const e of TAX_EDGES) {
      st.edges[e.id] = { visible: true, active: true, dim: false, relation: e.relation };
    }
    st.callout =
      'is-a → klasy\ninstance → indywid\nhas-part → części\n(trzy różne role!)';
    push(
      st,
      'Podsumowanie: trzy etykiety, trzy różne role w wiedzy. Sieć semantyczna to nie „dowolny ' +
        'graf z etykietami" — znaczenie relacji determinuje inferencję (dziedziczenie działa tylko ' +
        'na is-a). W recall ten temat w ogóle nie padł, choć graf konceptów go oznaczał jako ' +
        'nauczony — stąd ta animacja.',
      'Trzy relacje — trzy sensy',
    );
  }

  return steps;
}

// ─── SCENARIUSZ 4: Relacje n-arne ───────────────────────────────────────────

type NaryNodeId = 'John' | 'Book' | 'Mary' | 'GiveEvent';

interface NaryEdgeDef {
  id: string;
  from: NaryNodeId;
  to: NaryNodeId;
  relation: SemanticRelation;
  label?: string;
}

const NARY_POS: Record<NaryNodeId, { x: number; y: number }> = {
  John: { x: 120, y: 120 },
  Book: { x: 350, y: 120 },
  Mary: { x: 580, y: 120 },
  GiveEvent: { x: 350, y: 260 },
};

interface NaryState {
  phase: 'text' | 'binary-bad' | 'reify' | 'nary' | 'summary';
  nodes: Record<NaryNodeId, { visible: boolean; status: SemanticNodeStatus; kind: 'class' | 'instance' | 'event' }>;
  edges: NaryEdgeDef[];
  showBinaryAttempt: boolean;
  showReified: boolean;
  showNaryLabel: boolean;
  callout?: string;
}

function buildNarySteps(): Step<NaryState>[] {
  const steps: Step<NaryState>[] = [];

  const empty = (): NaryState => ({
    phase: 'text',
    nodes: {
      John: { visible: false, status: 'idle', kind: 'instance' },
      Book: { visible: false, status: 'idle', kind: 'instance' },
      Mary: { visible: false, status: 'idle', kind: 'instance' },
      GiveEvent: { visible: false, status: 'idle', kind: 'event' },
    },
    edges: [],
    showBinaryAttempt: false,
    showReified: false,
    showNaryLabel: false,
  });

  const push = (state: NaryState, narration: string, caption: string) => {
    steps.push({ state: structuredClone(state), narration, caption });
  };

  {
    const st = empty();
    st.phase = 'text';
    st.callout = 'Fakt: „John dał książkę Mary"\n3 uczestników: kto, co, komu';
    push(
      st,
      'Wiele faktów w naturalnym języku ma więcej niż DWÓCH uczestników: „John dał książkę Mary" ' +
        'wymaga trzech ról — dający, przedmiot, odbiorca. Sieć semantyczna w najprostszej postaci ' +
        'ma tylko krawędzie binarne (para węzłów + etykieta). Czy to wystarczy?',
      'Fakt 3-argumentowy',
    );
  }

  {
    const st = empty();
    st.phase = 'binary-bad';
    st.nodes.John = { visible: true, status: 'active', kind: 'instance' };
    st.nodes.Book = { visible: true, status: 'active', kind: 'instance' };
    st.nodes.Mary = { visible: true, status: 'active', kind: 'instance' };
    st.showBinaryAttempt = true;
    st.edges = [
      { id: 'j-b', from: 'John', to: 'Book', relation: 'gave', label: 'gave' },
      { id: 'b-m', from: 'Book', to: 'Mary', relation: 'wrong', label: 'to?' },
    ];
    st.callout = 'Próba binarna:\nJohn→Book „gave"\nBook→Mary „to?" — kto komu?';
    push(
      st,
      'Próba zapisu samymi krawędziami binarnymi: John —gave→ Book oraz Book —to?→ Mary. Problem: ' +
        'druga krawędź sugeruje, że KSIĄŻKA coś robi Mary, a nie że John przekazuje Mary. Brakuje ' +
        'jednego węzła łączącego TRZECH uczestników — siła ekspresji binarnej sieci jest ograniczona.',
      'Binarna próba — niewystarczająca',
    );
  }

  {
    const st = empty();
    st.phase = 'reify';
    st.nodes.John = { visible: true, status: 'idle', kind: 'instance' };
    st.nodes.Book = { visible: true, status: 'idle', kind: 'instance' };
    st.nodes.Mary = { visible: true, status: 'idle', kind: 'instance' };
    st.nodes.GiveEvent = { visible: true, status: 'active', kind: 'event' };
    st.showReified = true;
    st.edges = [
      { id: 'e-agent', from: 'GiveEvent', to: 'John', relation: 'has', label: 'agent' },
      { id: 'e-object', from: 'GiveEvent', to: 'Book', relation: 'has', label: 'object' },
      { id: 'e-recip', from: 'GiveEvent', to: 'Mary', relation: 'has', label: 'recipient' },
    ];
    st.callout = 'Reifikacja: węzeł GiveEvent\n+ role agent/object/recipient';
    push(
      st,
      'Reifikacja: tworzymy węzeł-zdarzenie GiveEvent i trzy binarne relacje roli (agent, object, ' +
        'recipient). To obejście ograniczenia binarności — jeden fakt 3-argumentowy staje się ' +
        'gwiazdą wokół węzła zdarzenia. Działa, ale graf rośnie szybko.',
      'Reifikacja zdarzenia',
    );
  }

  {
    const st = empty();
    st.phase = 'nary';
    st.nodes.John = { visible: true, status: 'idle', kind: 'instance' };
    st.nodes.Book = { visible: true, status: 'idle', kind: 'instance' };
    st.nodes.Mary = { visible: true, status: 'idle', kind: 'instance' };
    st.showNaryLabel = true;
    st.callout = 'Relacja 3-argumentowa:\ngave(John, Book, Mary)';
    push(
      st,
      'Alternatywa: relacja n-arne (tu 3-argumentowa) gave(John, Book, Mary) — jeden symbol relacji ' +
        'łączy wszystkich uczestników naraz. Formalnie gave ⊆ Agent × Object × Recipient. ' +
        'To zwiększa siłę ekspresji sieci (exam3 Q5a: więcej typów relacji → większa użyteczność).',
      'Relacja 3-argumentowa',
    );
  }

  {
    const st = empty();
    st.phase = 'summary';
    st.nodes.John = { visible: true, status: 'idle', kind: 'instance' };
    st.nodes.Book = { visible: true, status: 'idle', kind: 'instance' };
    st.nodes.Mary = { visible: true, status: 'idle', kind: 'instance' };
    st.nodes.GiveEvent = { visible: true, status: 'highlight', kind: 'event' };
    st.showReified = true;
    st.showNaryLabel = true;
    st.edges = [
      { id: 'e-agent', from: 'GiveEvent', to: 'John', relation: 'has', label: 'agent' },
      { id: 'e-object', from: 'GiveEvent', to: 'Book', relation: 'has', label: 'object' },
      { id: 'e-recip', from: 'GiveEvent', to: 'Mary', relation: 'has', label: 'recipient' },
    ];
    st.callout =
      'Trójki O-A-V ≠ relacje n-arne\ndowolnej krotności (exam3 Q5d)\nBinarna sieć wymaga reifikacji';
    push(
      st,
      'Podsumowanie ekspresji: (1) czysto binarna sieć bez reifikacji gubi sens wieloargumentowych ' +
        'faktów; (2) reifikacja lub relacje n-arne to standardowe rozwiązania; (3) trójki ' +
        '(Obiekt, Atrybut, Wartość) z wykładu to inny format — NIE zastępują automatycznie relacji ' +
        'dowolnej krotności (exam3 Q5d fałsz). Tekst też nie konwertuje się automatycznie na sieć ' +
        '(exam3 Q5c fałsz) — to nie ten sam format co proza.',
      'Siła ekspresji — wnioski',
    );
  }

  return steps;
}

function renderNary(state: NaryState): React.ReactNode {
  return (
    <>
      <SemanticArrowDefs />
      <text x={350} y={22} textAnchor="middle" fontSize={14} fontWeight="bold" fill="#0f172a">
        Relacje n-arne — gave(John, Book, Mary)
      </text>

      {state.phase === 'text' && (
        <text x={350} y={200} textAnchor="middle" fontSize={13} fill="#475569">
          „John dał książkę Mary"
        </text>
      )}

      {state.showNaryLabel && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <rect x={175} y={330} width={350} height={36} rx={6} fill="#f3e8ff" stroke="#9333ea" />
          <text x={350} y={352} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#6b21a8">
            gave(John, Book, Mary)
          </text>
        </motion.g>
      )}

      {state.edges.map((e) => {
        const p1 = NARY_POS[e.from];
        const p2 = NARY_POS[e.to];
        return (
          <RelationEdge
            key={e.id}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            relation={e.relation}
            active={state.showReified}
            labelOverride={e.label}
            labelOffset={e.id === 'e-recip' ? 12 : e.id === 'e-object' ? -10 : 0}
          />
        );
      })}

      {state.showBinaryAttempt && (
        <>
          <RelationEdge
            x1={NARY_POS.John.x}
            y1={NARY_POS.John.y}
            x2={NARY_POS.Book.x}
            y2={NARY_POS.Book.y}
            relation="gave"
            active
          />
          <RelationEdge
            x1={NARY_POS.Book.x}
            y1={NARY_POS.Book.y}
            x2={NARY_POS.Mary.x}
            y2={NARY_POS.Mary.y}
            relation="wrong"
            active
            labelOverride="to?"
          />
        </>
      )}

      {(Object.keys(NARY_POS) as NaryNodeId[]).map((id) => {
        const nv = state.nodes[id];
        if (!nv.visible) return null;
        return (
          <SemanticNode
            key={id}
            x={NARY_POS[id].x}
            y={NARY_POS[id].y}
            label={id}
            kind={nv.kind}
            status={nv.status}
            kindLabel={nv.kind === 'event' ? 'event' : 'instance'}
          />
        );
      })}

      {state.callout && (
        <>
          <rect x={30} y={360} width={280} height={68} rx={6} fill="#fffbeb" stroke="#f59e0b" strokeWidth={1.5} />
          <text x={40} y={380} fontSize={10} fill="#78350f">
            {state.callout.split('\n').map((line, i) => (
              <tspan key={i} x={40} dy={i === 0 ? 0 : 14}>
                {line}
              </tspan>
            ))}
          </text>
        </>
      )}
    </>
  );
}

// ─── TEORIA ──────────────────────────────────────────────────────────────────

const theory = (
  <div>
    <h3>Wstęp</h3>
    <p>
      Sieć semantyczna to graf reprezentacji wiedzy: wierzchołki <Tex math="V" /> to koncepty, a
      krawędzie <Tex math="S" /> niosą etykiety relacji. Formalnie{' '}
      <Tex math="G = (V, S, u)" /> gdzie <Tex math="u" /> przypisuje relację każdej krawędzi.
      W przeciwieństwie do gołego tekstu, struktura jest jawna — inferencja (np. dziedziczenie)
      podąża wzdłuż określonych typów relacji.
    </p>

    <h3>Relacje pierwszego rzędu</h3>
    <ul>
      <li>
        <strong>is-a</strong> — taksonomia klas: Dog is-a Mammal. Tranzytywne dziedziczenie właściwości
        w dół hierarchii.
      </li>
      <li>
        <strong>instance</strong> — indywid należy do klasy: Fido instance Dog. Egzemplarz, nie
        podklasa.
      </li>
      <li>
        <strong>has-part</strong> — meronimia: Dog has-part Paw. Część całości, bez dziedziczenia
        taksonomicznego.
      </li>
      <li>
        <strong>has</strong> — atrybut lub rola (np. agent zdarzenia po reifikacji).
      </li>
    </ul>

    <h3>Dziedziczenie</h3>
    <p>
      Właściwości zdefiniowane przy węźle klasy (np. Mammal: warm-blooded) propagują w dół wzdłuż
      is-a do podklas (Dog) i dalej do instancji (Fido) przez instance. Węzły mogą nadpisywać
      (override) odziedziczone wartości lub dodawać lokalne atrybuty. Has-part tego mechanizmu nie
      uruchamia.
    </p>

    <h3>Siła ekspresji i relacje n-arne</h3>
    <p>
      Fakt „John dał książkę Mary" ma trzech uczestników — czysto binarna sieć wymaga reifikacji
      (węzeł zdarzenia GiveEvent + role) albo relacji 3-argumentowej gave(John, Book, Mary).
      Zwiększenie zbioru typów relacji (w tym n-arnych) zwiększa siłę ekspresji sieci (exam3 Q5a).
    </p>

    <h3>Częsta pomyłka do skorygowania</h3>
    <p>
      Graf konceptów oznaczał sieci semantyczne jako „nauczone", ale recall wykładu 5 nie zawiera
      ani jednej wzmianki — temat był realną luką, nie potwierdzeniem wiedzy. Drugi błąd: traktowanie
      is-a, instance i has-part jako zamiennych etykiet na strzałkach — każda ma inny mechanizm
      inferencji. Trzeci: mylenie trójek (Obiekt, Atrybut, Wartość) z możliwością wyrażenia relacji
      dowolnej krotności (exam3 Q5d — fałsz) albo myślenie, że tekst zawsze da się automatycznie
      przekształcić w sieć semantyczną (exam3 Q5c — fałsz; to nie ten sam format co proza).
    </p>

    <h3>Złożoność i granice</h3>
    <ul>
      <li>
        Wnioskowanie z dziedziczeniem: w praktyce liniowe w głębokości hierarchii is-a,{' '}
        <Tex math="O(h)" /> na zapytanie o atrybut (h = wysokość taksonomii).
      </li>
      <li>
        Sieć jako ogólny etykietowany graf nie gwarantuje spójności logicznej — to reprezentacja
        strukturalna, nie automatyczny system dedukcji (exam3 Q5b).
      </li>
    </ul>
  </div>
);

// ─── EKSPORT ─────────────────────────────────────────────────────────────────

const module: TopicModule = {
  meta: {
    id: '05',
    slug: '05-sieci-semantyczne',
    title: 'Sieci semantyczne',
    category: 'csp-logika-planowanie',
    summary:
      'Ta sama taksonomia zwierząt (Animal→Mammal→Dog→Fido + Paw): struktura węzłów i relacji, ' +
      'dziedziczenie przez is-a, kontrast is-a/instance/has-part oraz ekspresja relacji n-arnych.',
  },

  theory,

  scenarios: [
    {
      id: 'struktura',
      title: '1. Struktura sieci',
      description: 'Węzły (koncepty) i etykietowane krawędzie is-a, instance, has-part na jednym przykładzie.',
      build: buildStructureSteps,
      render: (state: TaxState) => renderTaxNetwork(state),
    },
    {
      id: 'dziedziczenie',
      title: '2. Dziedziczenie przez is-a',
      description: 'warm-blooded z Mammal → Dog → Fido; właściwości lokalne vs odziedziczone; Paw bez dziedziczenia.',
      build: buildInheritanceSteps,
      render: (state: TaxState) => renderTaxNetwork(state),
    },
    {
      id: 'kontrast-relacji',
      title: '3. is-a vs instance vs has-part',
      description: 'Trzy relacje podświetlane osobno — i błąd „Fido is-a Paw" pokazujący, że nie są zamienne.',
      build: buildRelationsSteps,
      render: (state: TaxState) => renderTaxNetwork(state),
    },
    {
      id: 'relacje-n-arne',
      title: '4. Relacje n-arne',
      description: '„John dał książkę Mary": limit krawędzi binarnych, reifikacja i relacja 3-argumentowa.',
      build: buildNarySteps,
      render: (state: NaryState) => renderNary(state),
    },
  ],
};

export default module;

void AnimatePresence;
void motion;
