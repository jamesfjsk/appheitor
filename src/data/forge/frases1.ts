// Frases da Ferraria, assuntos 1 a 10: 36 por assunto, 6 por dia, sem repetir em 6 dias. Cada frase vira até 4 barras (forgeBank.ts).
//
// = regra que vale para as linhas de baixo
// pedaço / [certa|errada tentadora|outra errada] / pedaço.  # tradução  # o que pedir na barra de escrever
// ! no começo: não serve para montar (a ordem inversa também daria uma frase certa)
// ^palavra: a que decide a resposta, acende no erro. Sem marca, quem escolhe é clue.ts.
// Terceiro campo: "read" pede "read" do jeito certo; "a ou an" dá as opções; * só pede a palavra que falta. Vazio: não tem barra de escrever.
// Trocar a certa por uma errada nunca pode dar outra frase certa.

export const FRASES_1: Record<string, string> = {
  u1: `
= I usa am.
I / [am|is|are] / at school. # Eu estou na escola. # am, is ou are
I / [am|are|is] / very tired. # Eu estou muito cansado. # am, is ou are
I / [am|is|are] / in the garden. # Eu estou no jardim. # am, is ou are
I / [am|are|is] / ready now. # Eu estou pronto agora. # am, is ou are
I / [am|is|are] / ten years old. # Eu tenho dez anos. # am, is ou are
= Uma pessoa só usa is.
Leo / [is|are|am] / late today. # O Leo está atrasado hoje. # am, is ou are
My mom / [is|are|am] / in the car. # Minha mãe está no carro. # am, is ou are
Ana / [is|are|am] / my friend. # A Ana é minha amiga. # am, is ou are
She / [is|are|am] / very tall. # Ela é muito alta. # am, is ou are
He / [is|are|am] / at home. # Ele está em casa. # am, is ou are
My dad / [is|are|am] / hungry. # Meu pai está com fome. # am, is ou are
= Um bicho só ou uma coisa só usa is.
My dog / [is|are|am] / under the table. # Meu cachorro está embaixo da mesa. # am, is ou are
The cat / [is|are|am] / on the bed. # O gato está em cima da cama. # am, is ou are
The ball / [is|are|am] / new. # A bola é nova. # am, is ou are
The water / [is|are|am] / very cold. # A água está muito fria. # am, is ou are
My room / [is|are|am] / big and clean. # Meu quarto é grande e limpo. # am, is ou are
It / [is|are|am] / a blue car. # É um carro azul. # am, is ou are
The door / [is|are|am] / open. # A porta está aberta. # am, is ou are
= Duas ou mais usam are.
The eggs / [are|is|am] / cold. # Os ovos estão frios. # am, is ou are
My boots / [are|is|am] / wet. # Minhas botas estão molhadas. # am, is ou are
The books / [are|is|am] / on the table. # Os livros estão em cima da mesa. # am, is ou are
My dogs / [are|is|am] / hungry. # Meus cachorros estão com fome. # am, is ou are
The plates / [are|is|am] / clean. # Os pratos estão limpos. # am, is ou are
My friends / [are|is|am] / at the park. # Meus amigos estão no parque. # am, is ou are
The shoes / [are|is|am] / under the bed. # Os sapatos estão embaixo da cama. # am, is ou are
Leo and Ana / [are|is|am] / happy. # O Leo e a Ana estão felizes. # am, is ou are
Two boys / [are|is|am] / at the door. # Dois meninos estão na porta. # am, is ou are
= You usa are.
You / [are|is|am] / my best friend. # Você é meu melhor amigo. # am, is ou are
You / [are|is|am] / very fast. # Você é muito rápido. # am, is ou are
You / [are|is|am] / late again. # Você está atrasado de novo. # am, is ou are
= We e they usam are.
We / [are|is|am] / at the beach. # Nós estamos na praia. # am, is ou are
We / [are|is|am] / ready for school. # Nós estamos prontos para a escola. # am, is ou are
We / [are|am|is] / in the kitchen. # Nós estamos na cozinha. # am, is ou are
They / [are|is|am] / my cousins. # Eles são meus primos. # am, is ou are
They / [are|is|am] / so funny. # Eles são tão engraçados. # am, is ou are
They / [are|is|am] / in the garden. # Eles estão no jardim. # am, is ou are
`,

  u2: `
= A palavra seguinte começa com som de vogal: an.
I want / [an|a] / apple. # Eu quero uma maçã. # a ou an
I have / [an|a] / orange. # Eu tenho uma laranja. # a ou an
There is / [an|a] / elephant at the zoo. # Tem um elefante no zoológico. # a ou an
She has / [an|a] / umbrella. # Ela tem um guarda-chuva. # a ou an
It is / [an|a] / old book. # É um livro velho. # a ou an
I see / [an|a] / ant on the table. # Eu vejo uma formiga em cima da mesa. # a ou an
He wants / [an|a] / ice cream. # Ele quer um sorvete. # a ou an
This is / [an|a] / easy game. # Este é um jogo fácil. # a ou an
There is / [an|a] / owl in the tree. # Tem uma coruja na árvore. # a ou an
I need / [an|a] / eraser. # Eu preciso de uma borracha. # a ou an
We have / [an|a] / orange cat. # Nós temos um gato laranja. # a ou an
Ana has / [an|a] / idea. # A Ana tem uma ideia. # a ou an
It is / [an|a] / empty box. # É uma caixa vazia. # a ou an
I eat / [an|a] / egg every day. # Eu como um ovo todo dia. # a ou an
He is / [an|a] / old man. # Ele é um homem velho. # a ou an
I want / [an|a] / onion in my salad. # Eu quero uma cebola na minha salada. # a ou an
Tom has / [an|a] / old bike. # O Tom tem uma bicicleta velha. # a ou an
It is / [an|a] / ugly hat. # É um chapéu feio. # a ou an
= A palavra seguinte começa com som de consoante: a.
I have / [a|an] / dog. # Eu tenho um cachorro. # a ou an
It is / [a|an] / big egg. # É um ovo grande. # a ou an
I want / [a|an] / banana. # Eu quero uma banana. # a ou an
There is / [a|an] / ball in my bag. # Tem uma bola na minha mochila. # a ou an
She has / [a|an] / red umbrella. # Ela tem um guarda-chuva vermelho. # a ou an
This is / [a|an] / green apple. # Esta é uma maçã verde. # a ou an
He has / [a|an] / blue bike. # Ele tem uma bicicleta azul. # a ou an
I need / [a|an] / pencil. # Eu preciso de um lápis. # a ou an
I see / [a|an] / small ant. # Eu vejo uma formiga pequena. # a ou an
We have / [a|an] / big house. # Nós temos uma casa grande. # a ou an
It is / [a|an] / good idea. # É uma boa ideia. # a ou an
Tom wants / [a|an] / cookie. # O Tom quer um biscoito. # a ou an
It is / [a|an] / short book. # É um livro curto. # a ou an
My dad has / [a|an] / white car. # Meu pai tem um carro branco. # a ou an
I eat / [a|an] / sandwich at school. # Eu como um sanduíche na escola. # a ou an
There is / [a|an] / lamp on the table. # Tem um abajur em cima da mesa. # a ou an
She is / [a|an] / teacher. # Ela é professora. # a ou an
I want / [a|an] / glass of water. # Eu quero um copo de água. # a ou an
`,

  u3: `
= Mais de um ganha -s.
I have / two / [dogs|dog]. # Eu tenho dois cachorros. # dog
I see / three / [books|book] / on the table. # Eu vejo três livros em cima da mesa. # book
She has / four / [cats|cat]. # Ela tem quatro gatos. # cat
There are / five / [eggs|egg] / in the box. # Tem cinco ovos na caixa. # egg
We need / two / [chairs|chair]. # Nós precisamos de duas cadeiras. # chair
He eats / three / [bananas|banana]. # Ele come três bananas. # banana
There are / six / [apples|apple] / in the bag. # Tem seis maçãs na sacola. # apple
I have / ten / [pencils|pencil]. # Eu tenho dez lápis. # pencil
Leo has / two / [brothers|brother]. # O Leo tem dois irmãos. # brother
I see / four / [birds|bird] / in the tree. # Eu vejo quatro pássaros na árvore. # bird
My dog has / four / [legs|leg]. # Meu cachorro tem quatro pernas. # leg
There are / seven / [days|day] / in a week. # Tem sete dias numa semana. # day
Ana wants / two / [cookies|cookie]. # A Ana quer dois biscoitos. # cookie
We have / three / [balls|ball]. # Nós temos três bolas. # ball
There are / eight / [cups|cup] / on the table. # Tem oito copos em cima da mesa. # cup
= Um só fica sem -s.
I have / one / [cat|cats]. # Eu tenho um gato. # cat
There is / one / [egg|eggs] / in the box. # Tem um ovo na caixa. # egg
She has / one / [sister|sisters]. # Ela tem uma irmã. # sister
I want / one / [apple|apples]. # Eu quero uma maçã. # apple
He has / a / [ball|balls]. # Ele tem uma bola. # ball
There is / a / [book|books] / on the bed. # Tem um livro em cima da cama. # book
I need / a / [chair|chairs]. # Eu preciso de uma cadeira. # chair
= A palavra tem -s: é mais de um.
I have / [two|one|a] / cats. # Eu tenho dois gatos.
She needs / [four|one|a] / eggs. # Ela precisa de quatro ovos.
I see / [five|one|a] / birds. # Eu vejo cinco pássaros.
= A palavra está sem -s: é um só.
He has / [one|two|three] / brother. # Ele tem um irmão.
There is / [one|two|three] / chair in my room. # Tem uma cadeira no meu quarto.
= Muitos também pede -s.
I have / many / [toys|toy]. # Eu tenho muitos brinquedos. # toy
There are / many / [trees|tree] / in the park. # Tem muitas árvores no parque. # tree
She has / many / [friends|friend]. # Ela tem muitos amigos. # friend
We see / many / [cars|car]. # Nós vemos muitos carros. # car
= Com are, é mais de um: ganha -s.
My / [shoes|shoe] / are new. # Meus sapatos são novos. # shoe
The / [boys|boy] / are tired. # Os meninos estão cansados. # boy
The / [dogs|dog] / are in the garden. # Os cachorros estão no jardim. # dog
My / [friends|friend] / are at school. # Meus amigos estão na escola. # friend
The / [cups|cup] / are clean. # Os copos estão limpos. # cup
`,

  u4: `
= Uma coisa só: there is.
There / [is|are|am] / a cat / under the bed. # Tem um gato embaixo da cama. # is ou are
There / [is|are|am] / an egg / in the fridge. # Tem um ovo na geladeira. # is ou are
There / [is|are|am] / a lamp / near my bed. # Tem um abajur perto da minha cama. # is ou are
There / [is|are|am] / a spider / in my room. # Tem uma aranha no meu quarto. # is ou are
There / [is|are|am] / one book / in my bag. # Tem um livro na minha mochila. # is ou are
There / [is|are|am] / a dog / at the door. # Tem um cachorro na porta. # is ou are
There / [is|are|am] / a boy / in the garden. # Tem um menino no jardim. # is ou are
There / [is|are|am] / a ball / under the chair. # Tem uma bola embaixo da cadeira. # is ou are
There / [is|are|am] / a park / near my house. # Tem um parque perto da minha casa. # is ou are
There / [is|are|am] / a bird / in the tree. # Tem um pássaro na árvore. # is ou are
There / [is|are|am] / a cake / in the kitchen. # Tem um bolo na cozinha. # is ou are
There / [is|are|am] / a new boy / in my class. # Tem um menino novo na minha sala. # is ou are
There / [is|are|am] / one cookie / in the box. # Tem um biscoito na caixa. # is ou are
= Duas ou mais: there are.
There / [are|is|am] / two eggs / in the box. # Tem dois ovos na caixa. # is ou are
There / [are|is|am] / three books / on the table. # Tem três livros em cima da mesa. # is ou are
There / [are|is|am] / four chairs / in the kitchen. # Tem quatro cadeiras na cozinha. # is ou are
There / [are|is|am] / two balls / in my bag. # Tem duas bolas na minha mochila. # is ou are
There / [are|is|am] / many trees / in the garden. # Tem muitas árvores no jardim. # is ou are
There / [are|is|am] / five birds / in the tree. # Tem cinco pássaros na árvore. # is ou are
There / [are|is|am] / two dogs / in the garden. # Tem dois cachorros no jardim. # is ou are
There / [are|is|am] / ten pencils / on the desk. # Tem dez lápis na carteira. # is ou are
There / [are|is|am] / red shoes / under the bed. # Tem sapatos vermelhos embaixo da cama. # is ou are
There / [are|is|am] / green apples / in the fridge. # Tem maçãs verdes na geladeira. # is ou are
There / [are|is|am] / three boys / at the door. # Tem três meninos na porta. # is ou are
There / [are|is|am] / six cups / on the table. # Tem seis copos em cima da mesa. # is ou are
There / [are|is|am] / many cars / in the street. # Tem muitos carros na rua. # is ou are
There / [are|is|am] / two beds / in my room. # Tem duas camas no meu quarto. # is ou are
There / [are|is|am] / two windows / in my room. # Tem duas janelas no meu quarto. # is ou are
There / [are|is|am] / two girls / in the park. # Tem duas meninas no parque. # is ou are
= Na pergunta, is e are vêm na frente. Uma coisa só: is.
[Is|Are|Am] / there / ^a ^cat / in the box? # Tem um gato na caixa? # is ou are
[Is|Are|Am] / there / ^a ^park / near your house? # Tem um parque perto da sua casa? # is ou are
[Is|Are|Am] / there / ^a ^dog / in the car? # Tem um cachorro no carro? # is ou are
= Na pergunta, is e are vêm na frente. Duas ou mais: are.
[Are|Is|Am] / there / ^two ^beds / in your room? # Tem duas camas no seu quarto? # is ou are
[Are|Is|Am] / there / ^many ^books / at school? # Tem muitos livros na escola? # is ou are
[Are|Is|Am] / there / ^three ^eggs / in the box? # Tem três ovos na caixa? # is ou are
[Are|Is|Am] / there / ^many ^cars / in the street? # Tem muitos carros na rua? # is ou are
`,

  u5: `
= Ação depois de want pede to.
I want / [to play|play|playing] / soccer. # Eu quero jogar bola. # play
We want / [to eat|eat|eating] / pizza. # Nós queremos comer pizza. # eat
I want / [to sit|sit|sitting] / here. # Eu quero sentar aqui. # sit
They want / [to go|go|going] / home. # Eles querem ir para casa. # go
I want / [to read|read|reading] / this book. # Eu quero ler este livro. # read
We want / [to watch|watch|watching] / TV. # Nós queremos ver TV. # watch
You want / [to drink|drink|drinking] / water. # Você quer beber água. # drink
I want / [to help|help|helping] / my dad. # Eu quero ajudar meu pai. # help
We want / [to see|see|seeing] / the dog. # Nós queremos ver o cachorro. # see
They want / [to swim|swim|swimming] / with us. # Eles querem nadar com a gente. # swim
I want / [to buy|buy|buying] / a ball. # Eu quero comprar uma bola. # buy
I want / [to ride|ride|riding] / my bike. # Eu quero andar de bicicleta. # ride
= Ação depois de need pede to.
I need / [to do|do|doing] / my homework. # Eu preciso fazer a lição. # do
We need / [to go|go|going] / to school. # Nós precisamos ir para a escola. # go
I need / [to drink|drink|drinking] / more water. # Eu preciso beber mais água. # drink
You need / [to eat|eat|eating] / lunch. # Você precisa almoçar. # eat
They need / [to wash|wash|washing] / the dishes. # Eles precisam lavar a louça. # wash
I need / [to clean|clean|cleaning] / my room. # Eu preciso limpar meu quarto. # clean
We need / [to buy|buy|buying] / milk. # Nós precisamos comprar leite. # buy
You need / [to brush|brush|brushing] / your teeth. # Você precisa escovar os dentes. # brush
I need / [to find|find|finding] / my shoes. # Eu preciso achar meus sapatos. # find
We need / [to wait|wait|waiting] / here. # Nós precisamos esperar aqui. # wait
I need / [to call|call|calling] / my mom. # Eu preciso ligar para a minha mãe. # call
= Coisa fica sem to.
I want / [a cookie|to a cookie] / now. # Eu quero um biscoito agora.
We need / [a ball|to a ball] / for the game. # Nós precisamos de uma bola para o jogo.
I want / [an apple|to an apple] / for lunch. # Eu quero uma maçã para o almoço.
You need / [a coat|to a coat] / today. # Você precisa de um casaco hoje.
They want / [a dog|to a dog] / for Christmas. # Eles querem um cachorro de Natal.
I need / [a pencil|to a pencil] / for school. # Eu preciso de um lápis para a escola.
We want / [pizza|to pizza] / for dinner. # Nós queremos pizza no jantar.
I need / [your help|to your help] / now. # Eu preciso da sua ajuda agora.
= Com don't é igual: a ação pede to.
I don't ^want / [to go|go|going] / to bed. # Eu não quero ir para a cama. # go
I don't ^want / [to eat|eat|eating] / fish. # Eu não quero comer peixe. # eat
We don't ^need / [to run|run|running] / today. # Nós não precisamos correr hoje. # run
They don't ^want / [to play|play|playing] / here. # Eles não querem brincar aqui. # play
You don't ^need / [to wait|wait|waiting] / for me. # Você não precisa me esperar. # wait
`,

  u6: `
= Isto consegue fazer: can.
A bird / [can|can't] / fly. # Um pássaro consegue voar. # can ou can't
A fish / [can|can't] / swim. # Um peixe consegue nadar. # can ou can't
A frog / [can|can't] / jump. # Um sapo consegue pular. # can ou can't
A horse / [can|can't] / run fast. # Um cavalo consegue correr rápido. # can ou can't
A cat / [can|can't] / climb a tree. # Um gato consegue subir numa árvore. # can ou can't
A baby / [can|can't] / cry. # Um bebê consegue chorar. # can ou can't
A monkey / [can|can't] / climb trees. # Um macaco consegue subir em árvores. # can ou can't
A rabbit / [can|can't] / jump. # Um coelho consegue pular. # can ou can't
A teacher / [can|can't] / read. # Um professor sabe ler. # can ou can't
A dog / [can|can't] / run. # Um cachorro consegue correr. # can ou can't
= Isto não consegue fazer: can't.
A fish / [can't|can] / walk. # Um peixe não consegue andar. # can ou can't
A dog / [can't|can] / fly. # Um cachorro não consegue voar. # can ou can't
A cow / [can't|can] / fly. # Uma vaca não consegue voar. # can ou can't
A baby / [can't|can] / drive a car. # Um bebê não consegue dirigir um carro. # can ou can't
A chair / [can't|can] / talk. # Uma cadeira não consegue falar. # can ou can't
A cat / [can't|can] / read. # Um gato não consegue ler. # can ou can't
A horse / [can't|can] / climb a tree. # Um cavalo não consegue subir numa árvore. # can ou can't
A tree / [can't|can] / walk. # Uma árvore não consegue andar. # can ou can't
A snake / [can't|can] / ride a bike. # Uma cobra não consegue andar de bicicleta. # can ou can't
A book / [can't|can] / eat. # Um livro não consegue comer. # can ou can't
= Depois de can, a ação fica sem to e sem -s.
I can / [swim|to swim|swims] / very well. # Eu sei nadar muito bem. # swim
She can / [run|runs|to run] / fast. # Ela consegue correr rápido. # run
Leo can / [play|plays|to play] / chess. # O Leo sabe jogar xadrez. # play
We can / [help|to help|helps] / you. # Nós podemos ajudar você. # help
He can / [ride|rides|to ride] / a bike. # Ele sabe andar de bicicleta. # ride
My dad can / [cook|cooks|to cook] / fish. # Meu pai sabe cozinhar peixe. # cook
Ana can / [read|reads|to read] / in English. # A Ana sabe ler em inglês. # read
They can / [jump|to jump|jumps] / very high. # Eles conseguem pular muito alto. # jump
You can / [sit|to sit|sits] / here. # Você pode sentar aqui. # sit
It can / [fly|flies|to fly] / very fast. # Ele consegue voar muito rápido. # fly
= Depois de can't também: sem to e sem -s.
I can't / [find|to find|finds] / my shoes. # Eu não consigo achar meus sapatos. # find
He can't / [sleep|sleeps|to sleep] / now. # Ele não consegue dormir agora. # sleep
She can't / [go|goes|to go] / to school. # Ela não pode ir à escola. # go
We can't / [see|to see|sees] / the ball. # Nós não conseguimos ver a bola. # see
Tom can't / [play|plays|to play] / today. # O Tom não pode jogar hoje. # play
They can't / [open|to open|opens] / the door. # Eles não conseguem abrir a porta. # open
`,

  u7: `
= He, she e it: a ação ganha -s.
He / [plays|play|playing] / soccer. # Ele joga bola. # play
She / [reads|read|reading] / every night. # Ela lê toda noite. # read
He / [runs|run|running] / very fast. # Ele corre muito rápido. # run
She / [likes|like|liking] / ice cream. # Ela gosta de sorvete. # like
It / [sleeps|sleep|sleeping] / on my bed. # Ele dorme na minha cama. # sleep
He / [eats|eat|eating] / fruit every day. # Ele come fruta todo dia. # eat
She / [drinks|drink|drinking] / milk. # Ela bebe leite. # drink
He / [walks|walk|walking] / to school. # Ele vai a pé para a escola. # walk
= Uma pessoa só: a ação ganha -s.
Leo / [plays|play|playing] / chess. # O Leo joga xadrez. # play
Ana / [reads|read|reading] / books. # A Ana lê livros. # read
Tom / [wants|want|wanting] / a dog. # O Tom quer um cachorro. # want
Bia / [helps|help|helping] / her mom. # A Bia ajuda a mãe dela. # help
My dad / [cooks|cook|cooking] / dinner. # Meu pai faz o jantar. # cook
My mom / [works|work|working] / at home. # Minha mãe trabalha em casa. # work
My sister / [sings|sing|singing] / very well. # Minha irmã canta muito bem. # sing
My teacher / [speaks|speak|speaking] / English. # Minha professora fala inglês. # speak
My brother / [needs|need|needing] / a coat. # Meu irmão precisa de um casaco. # need
= Um bicho só: a ação ganha -s.
My dog / [sleeps|sleep|sleeping] / on the sofa. # Meu cachorro dorme no sofá. # sleep
The cat / [drinks|drink|drinking] / water. # O gato bebe água. # drink
A cow / [eats|eat|eating] / grass. # Uma vaca come grama. # eat
The bird / [sings|sing|singing] / in the tree. # O pássaro canta na árvore. # sing
= I, you, we e they ficam sem -s.
I / [play|plays|playing] / soccer. # Eu jogo bola. # play
I / [like|likes|liking] / pizza. # Eu gosto de pizza. # like
You / [run|runs|running] / very fast. # Você corre muito rápido. # run
We / [read|reads|reading] / every day. # Nós lemos todo dia. # read
They / [want|wants|wanting] / a ball. # Eles querem uma bola. # want
We / [live|lives|living] / in Brazil. # Nós moramos no Brasil. # live
I / [drink|drinks|drinking] / juice. # Eu bebo suco. # drink
They / [walk|walks|walking] / to school. # Eles vão a pé para a escola. # walk
You / [speak|speaks|speaking] / English. # Você fala inglês. # speak
I / [need|needs|needing] / a new coat. # Eu preciso de um casaco novo. # need
= Duas pessoas ou mais: sem -s.
Leo and Ana / [like|likes|liking] / music. # O Leo e a Ana gostam de música. # like
My friends / [play|plays|playing] / soccer. # Meus amigos jogam bola. # play
My dogs / [sleep|sleeps|sleeping] / outside. # Meus cachorros dormem lá fora. # sleep
The boys / [want|wants|wanting] / pizza. # Os meninos querem pizza. # want
My parents / [work|works|working] / in the city. # Meus pais trabalham na cidade. # work
`,

  u8: `
= He, she e it usam doesn't.
He / [doesn't|don't|not] / like fish. # Ele não gosta de peixe. # don't ou doesn't
She / [doesn't|don't|not] / drink coffee. # Ela não bebe café. # don't ou doesn't
He / [doesn't|don't|not] / watch TV. # Ele não vê TV. # don't ou doesn't
She / [doesn't|don't|not] / play chess. # Ela não joga xadrez. # don't ou doesn't
It / [doesn't|don't|not] / eat carrots. # Ele não come cenoura. # don't ou doesn't
= Uma pessoa só ou um bicho só usa doesn't.
My mom / [doesn't|don't|not] / drive at night. # Minha mãe não dirige à noite. # don't ou doesn't
Leo / [doesn't|don't|not] / eat carrots. # O Leo não come cenoura. # don't ou doesn't
Ana / [doesn't|don't|not] / like milk. # A Ana não gosta de leite. # don't ou doesn't
My dog / [doesn't|don't|not] / like cats. # Meu cachorro não gosta de gatos. # don't ou doesn't
The cat / [doesn't|don't|not] / want water. # O gato não quer água. # don't ou doesn't
My dad / [doesn't|don't|not] / work today. # Meu pai não trabalha hoje. # don't ou doesn't
Tom / [doesn't|don't|not] / have a bike. # O Tom não tem bicicleta. # don't ou doesn't
The bus / [doesn't|don't|not] / stop here. # O ônibus não para aqui. # don't ou doesn't
My sister / [doesn't|don't|not] / sleep early. # Minha irmã não dorme cedo. # don't ou doesn't
= I e you usam don't.
I / [don't|doesn't|not] / like onions. # Eu não gosto de cebola. # don't ou doesn't
I / [don't|doesn't|not] / have a dog. # Eu não tenho cachorro. # don't ou doesn't
I / [don't|doesn't|not] / know his name. # Eu não sei o nome dele. # don't ou doesn't
You / [don't|doesn't|not] / need a coat. # Você não precisa de casaco. # don't ou doesn't
You / [don't|doesn't|not] / eat meat. # Você não come carne. # don't ou doesn't
I / [don't|doesn't|not] / want tea. # Eu não quero chá. # don't ou doesn't
= We, they e duas ou mais usam don't.
We / [don't|doesn't|not] / have school today. # Nós não temos aula hoje. # don't ou doesn't
They / [don't|doesn't|not] / play here. # Eles não brincam aqui. # don't ou doesn't
We / [don't|doesn't|not] / watch TV at night. # Nós não vemos TV à noite. # don't ou doesn't
They / [don't|doesn't|not] / speak English. # Eles não falam inglês. # don't ou doesn't
My friends / [don't|doesn't|not] / like fish. # Meus amigos não gostam de peixe. # don't ou doesn't
Leo and Ana / [don't|doesn't|not] / drink coffee. # O Leo e a Ana não bebem café. # don't ou doesn't
My dogs / [don't|doesn't|not] / sleep inside. # Meus cachorros não dormem dentro de casa. # don't ou doesn't
We / [don't|doesn't|not] / eat late. # Nós não comemos tarde. # don't ou doesn't
= Depois de doesn't, a ação fica sem -s.
He doesn't / [like|likes|liking] / tea. # Ele não gosta de chá. # like
She doesn't / [play|plays|playing] / soccer. # Ela não joga bola. # play
Ana doesn't / [eat|eats|eating] / fish. # A Ana não come peixe. # eat
My dog doesn't / [run|runs|running] / fast. # Meu cachorro não corre rápido. # run
Tom doesn't / [want|wants|wanting] / milk. # O Tom não quer leite. # want
It doesn't / [work|works|working] / now. # Não funciona agora. # work
He doesn't / [live|lives|living] / here. # Ele não mora aqui. # live
Bia doesn't / [read|reads|reading] / at night. # A Bia não lê à noite. # read
`,

  u9: `
= Frase que afirma pede some.
I have / [some|any] / apples. # Eu tenho algumas maçãs. # some ou any
We need / [some|any] / bread. # Nós precisamos de um pouco de pão. # some ou any
There are / [some|any] / eggs in the fridge. # Tem alguns ovos na geladeira. # some ou any
She has / [some|any] / new books. # Ela tem alguns livros novos. # some ou any
I want / [some|any] / water. # Eu quero um pouco de água. # some ou any
He eats / [some|any] / grapes. # Ele come algumas uvas. # some ou any
There is / [some|any] / juice on the table. # Tem um pouco de suco na mesa. # some ou any
They have / [some|any] / cookies. # Eles têm alguns biscoitos. # some ou any
I see / [some|any] / birds in the tree. # Eu vejo alguns pássaros na árvore. # some ou any
We need / [some|any] / milk for the cake. # Nós precisamos de um pouco de leite para o bolo. # some ou any
Tom has / [some|any] / money. # O Tom tem um pouco de dinheiro. # some ou any
There are / [some|any] / boys in the park. # Tem alguns meninos no parque. # some ou any
= Pergunta pede any.
Do you have / [any|some] / pencils? # Você tem algum lápis? # some ou any
Are there / [any|some] / eggs? # Tem algum ovo? # some ou any
Is there / [any|some] / milk in the fridge? # Tem leite na geladeira? # some ou any
Does she have / [any|some] / brothers? # Ela tem algum irmão? # some ou any
Are there / [any|some] / dogs in the park? # Tem algum cachorro no parque? # some ou any
Do they have / [any|some] / books? # Eles têm algum livro? # some ou any
Is there / [any|some] / bread? # Tem pão? # some ou any
Do you see / [any|some] / birds? # Você vê algum pássaro? # some ou any
Does he have / [any|some] / friends here? # Ele tem algum amigo aqui? # some ou any
Are there / [any|some] / chairs in the room? # Tem alguma cadeira no quarto? # some ou any
Do we have / [any|some] / homework? # Nós temos alguma lição? # some ou any
Is there / [any|some] / juice? # Tem suco? # some ou any
= Frase com not pede any.
I don't have / [any|some] / money. # Eu não tenho nenhum dinheiro. # some ou any
There aren't / [any|some] / apples. # Não tem nenhuma maçã. # some ou any
She doesn't have / [any|some] / pets. # Ela não tem nenhum bicho de estimação. # some ou any
We don't need / [any|some] / help. # Nós não precisamos de nenhuma ajuda. # some ou any
There isn't / [any|some] / milk. # Não tem nenhum leite. # some ou any
He doesn't eat / [any|some] / fruit. # Ele não come nenhuma fruta. # some ou any
They don't have / [any|some] / toys. # Eles não têm nenhum brinquedo. # some ou any
I don't see / [any|some] / cars. # Eu não vejo nenhum carro. # some ou any
There aren't / [any|some] / books here. # Não tem nenhum livro aqui. # some ou any
Tom doesn't want / [any|some] / juice. # O Tom não quer nenhum suco. # some ou any
We don't have / [any|some] / eggs. # Nós não temos nenhum ovo. # some ou any
There isn't / [any|some] / water in the glass. # Não tem nenhuma água no copo. # some ou any
`,

  u10: `
= O motivo também precisa de alguém: it is.
I stay home because / [it is|is|it] / cold. # Eu fico em casa porque está frio.
I wear a hat because / [it is|is|it] / hot. # Eu uso chapéu porque está calor.
I am happy because / [it is|is|it] / Friday. # Eu estou feliz porque é sexta.
I drink water because / [it is|is|it] / hot. # Eu bebo água porque está calor.
I need my umbrella because / [it is|is|it] / raining. # Eu preciso do guarda-chuva porque está chovendo.
I can't see because / [it is|is|it] / dark. # Eu não consigo ver porque está escuro.
I like this game because / [it is|is|it] / easy. # Eu gosto deste jogo porque ele é fácil.
= O motivo também precisa de alguém: I am.
I eat because / [I am|am|I] / hungry. # Eu como porque estou com fome.
I sleep because / [I am|am|I] / tired. # Eu durmo porque estou cansado.
I run because / [I am|am|I] / late. # Eu corro porque estou atrasado.
I smile because / [I am|am|I] / happy. # Eu sorrio porque estou feliz.
I stay in bed because / [I am|am|I] / sick. # Eu fico na cama porque estou doente.
I drink juice because / [I am|am|I] / thirsty. # Eu bebo suco porque estou com sede.
= O motivo também precisa de alguém: he is, she is.
She eats because / [she is|is|she] / hungry. # Ela come porque está com fome.
He sleeps because / [he is|is|he] / tired. # Ele dorme porque está cansado.
Leo runs because / [he is|is|he] / late. # O Leo corre porque está atrasado.
Ana smiles because / [she is|is|she] / happy. # A Ana sorri porque está feliz.
Tom stays home because / [he is|is|he] / sick. # O Tom fica em casa porque está doente.
= O motivo também precisa de alguém: we are, they are.
We eat because / [we are|are|we] / hungry. # Nós comemos porque estamos com fome.
They run because / [they are|are|they] / late. # Eles correm porque estão atrasados.
We stop because / [we are|are|we] / tired. # Nós paramos porque estamos cansados.
= Because responde: ele traz o motivo. Why só pergunta.
! I am late / [because|why|what] / the bus is slow. # Eu estou atrasado porque o ônibus está devagar. # because ou why
! I like Leo / [because|why|what] / he is funny. # Eu gosto do Leo porque ele é engraçado. # because ou why
! We wait / [because|why|what] / dinner is not ready. # Nós esperamos porque o jantar não está pronto. # because ou why
! I study / [because|why|what] / I have a test. # Eu estudo porque tenho prova. # because ou why
! He cries / [because|why|what] / his leg hurts. # Ele chora porque a perna dele dói. # because ou why
! She is sad / [because|why|what] / her dog is sick. # Ela está triste porque o cachorro dela está doente. # because ou why
! I need a coat / [because|why|what] / it is cold. # Eu preciso de um casaco porque está frio. # because ou why
! They are happy / [because|why|what] / we have pizza. # Eles estão felizes porque nós temos pizza. # because ou why
! I can't play / [because|why|what] / I have homework. # Eu não posso brincar porque tenho lição. # because ou why
! Tom is wet / [because|why|what] / it is raining. # O Tom está molhado porque está chovendo. # because ou why
= Why pergunta o motivo. Because só responde.
[Why|Because|Who] / are you / late^? # Por que você está atrasado? # because ou why
[Why|Because|Who] / is she / sad^? # Por que ela está triste? # because ou why
[Why|Because|Who] / do you / like soccer^? # Por que você gosta de futebol? # because ou why
[Why|Because|Who] / are they / here^? # Por que eles estão aqui? # because ou why
[Why|Because|Who] / is Tom / wet^? # Por que o Tom está molhado? # because ou why
`,
};
