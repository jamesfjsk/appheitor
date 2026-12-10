// Gerado por design/pets-2026-12/v2/montar.cjs. Não editar à mão.
// Folha de cada pet: uma linha por animação. rows: nome -> [linha, quadros].

export interface PetSheet {
  src: string;
  /** Largura e altura da célula. */
  w: number;
  h: number;
  /** Linha do chão dentro da célula. */
  foot: number;
  rows: Record<string, [number, number]>;
}

export const PET_SHEETS: Record<string, PetSheet> = {
  pet_wolf: {
    src: '/assets/village/pets/lobo-folha.png',
    w: 84,
    h: 55,
    foot: 51,
    rows: {
      parado: [0, 8],
      'corre-south': [1, 5],
      'corre-east': [2, 8],
      'corre-north': [3, 5],
      feliz: [4, 13],
      uiva: [5, 17],
      rabo: [6, 17],
      cava: [7, 17],
      deita: [8, 13],
      dorme: [9, 8],
      carinho: [10, 16],
      espera: [11, 8],
      pega: [12, 9],
      'traz-east': [13, 8],
      entrega: [14, 8]
    }
  },
  pet_cat: {
    src: '/assets/village/pets/gato-folha.png',
    w: 54,
    h: 50,
    foot: 44,
    rows: {
      parado: [0, 8],
      'corre-south': [1, 6],
      'corre-east': [2, 8],
      'corre-north': [3, 6],
      feliz: [4, 17],
      lava: [5, 17],
      espreguica: [6, 17],
      bote: [7, 17],
      deita: [8, 13],
      dorme: [9, 8],
      carinho: [10, 16],
      tapa: [11, 13]
    }
  },
  pet_parrot: {
    src: '/assets/village/pets/papagaio-folha.png',
    w: 54,
    h: 51,
    foot: 47,
    rows: {
      parado: [0, 8],
      'voa-south': [1, 5],
      'voa-east': [2, 5],
      'voa-north': [3, 4],
      feliz: [4, 13],
      danca: [5, 17],
      penas: [6, 17],
      canta: [7, 13],
      deita: [8, 9],
      dorme: [9, 8],
      'decola-south': [10, 9],
      'decola-east': [11, 9],
      'decola-north': [12, 9]
    }
  },
  pet_reindeer: {
    src: '/assets/village/pets/rena-folha.png',
    w: 60,
    h: 58,
    foot: 54,
    rows: {
      parado: [0, 8],
      'corre-south': [1, 5],
      'corre-east': [2, 8],
      'corre-north': [3, 8],
      feliz: [4, 13],
      salta: [5, 17],
      neve: [6, 17],
      gira: [7, 17],
      deita: [8, 13],
      dorme: [9, 8],
      carinho: [10, 16],
      come: [11, 17],
      espera: [12, 8]
    }
  }
};
