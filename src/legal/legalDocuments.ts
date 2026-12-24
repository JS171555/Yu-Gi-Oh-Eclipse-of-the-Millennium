/**
 * Documentos legais exibidos no jogo. O texto é conteúdo, não lógica: ao alterá-lo de forma relevante,
 * atualize LEGAL_VERSION para que o novo aceite seja registrado com a versão correta.
 */
export const LEGAL_VERSION = '2026-12-24';
export const LEGAL_UPDATED_LABEL = '24 de dezembro de 2026';
export const GAME_NAME = 'Yu-Gi-Oh! Eclipse of the Millennium';

/** Contato para solicitações de privacidade e suporte. Configurável por ambiente (VITE_LEGAL_CONTACT_EMAIL). */
const configuredContact = (import.meta.env as Record<string, string | undefined>).VITE_LEGAL_CONTACT_EMAIL?.trim();
export const LEGAL_CONTACT_EMAIL: string | null = configuredContact && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configuredContact) ? configuredContact : null;
const CONTACT = LEGAL_CONTACT_EMAIL ? `pelo e-mail ${LEGAL_CONTACT_EMAIL}` : 'pelo canal de suporte indicado no próprio jogo';

export type LegalBlock = string | { list: string[] };
export type LegalSection = { id: string; title: string; body: LegalBlock[] };
export type LegalDocument = { id: 'privacy' | 'terms'; title: string; short: string; intro: string; sections: LegalSection[] };

export const PRIVACY_POLICY: LegalDocument = {
  id: 'privacy',
  title: 'Política de Privacidade',
  short: 'Privacidade',
  intro: `Esta Política explica, de forma clara, quais dados pessoais o ${GAME_NAME} ("Jogo") trata, para quê, com quem são compartilhados e quais são os seus direitos, em conformidade com a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018, "LGPD"). Última atualização: ${LEGAL_UPDATED_LABEL}.`,
  sections: [
    {
      id: 'controlador', title: '1. Quem é o responsável pelos dados',
      body: [
        `O Jogo é um projeto independente, mantido por seu desenvolvedor ("nós"), que atua como controlador dos dados pessoais tratados por meio da conta de jogador. Solicitações relacionadas a esta Política podem ser feitas ${CONTACT}.`,
        'Você pode jogar como convidado sem criar conta. Nesse modo, o progresso fica apenas no seu dispositivo e não enviamos dados de jogo aos nossos servidores, exceto o mínimo técnico necessário para partidas online, se você as iniciar.',
      ],
    },
    {
      id: 'dados', title: '2. Quais dados coletamos',
      body: [
        'Tratamos somente os dados necessários para o funcionamento do Jogo:',
        { list: [
          'Dados de conta: endereço de e-mail e senha (armazenada pelo provedor de autenticação apenas de forma protegida, nunca em texto legível). Ao entrar com o Google, recebemos os dados básicos que o Google compartilha, como e-mail, nome e foto de perfil.',
          'Dados de jogo: deck, coleção de cartas, progresso, configurações, saldo e itens da loja, nome de perfil, retrato e cartas favoritas.',
          'Dados do modo ranqueado: elo, estrelas, XP, vitórias, derrotas, histórico de partidas ranqueadas (incluindo o nome de exibição do oponente) e posição no placar.',
          'Dados sociais: ID público de jogador, nome de exibição, retrato, cartas favoritas, lista de amigos, pedidos de amizade, convites de duelo e estado de presença (online ou em duelo).',
          'Dados técnicos: endereço IP, tipo de navegador e dispositivo, e registros de conexão gerados pela infraestrutura, usados para segurança, prevenção de abusos e estabilidade das partidas online.',
        ] },
        'Não coletamos dados sensíveis, não solicitamos documentos de identificação e não usamos seus dados para publicidade comportamental.',
      ],
    },
    {
      id: 'finalidades', title: '3. Para que usamos seus dados e em que base legal',
      body: [
        { list: [
          'Criar e manter sua conta, autenticar seu acesso e sincronizar seu progresso entre dispositivos (execução do contrato de uso).',
          'Operar partidas online, ranqueado, placar, amigos, convites e loja do Jogo (execução do contrato de uso).',
          'Exibir seu nome, retrato, elo e estatísticas a outros jogadores nas funções sociais e competitivas descritas abaixo (execução do contrato e legítimo interesse em oferecer uma experiência multijogador).',
          'Proteger o Jogo e os jogadores contra fraude, trapaça, abuso e acessos indevidos (legítimo interesse e prevenção a fraudes).',
          'Cumprir obrigações legais e responder a solicitações de autoridades competentes (obrigação legal).',
          'Registrar a data e a versão do seu aceite destes documentos (cumprimento de obrigação legal e exercício regular de direitos).',
        ] },
      ],
    },
    {
      id: 'visibilidade', title: '4. O que outros jogadores podem ver',
      body: [
        'Para que as funções multijogador funcionem, determinadas informações ficam visíveis a outros jogadores: nome de exibição, retrato, ID público, elo e estatísticas ranqueadas, cartas favoritas e, para seus amigos, se você está online ou em duelo. Seu e-mail, seu inventário completo, suas configurações e seus identificadores internos de autenticação nunca são exibidos publicamente.',
        'Você pode alterar seu nome e retrato a qualquer momento no perfil. Escolha um nome que não revele informações pessoais que você prefira manter privadas.',
      ],
    },
    {
      id: 'compartilhamento', title: '5. Com quem compartilhamos dados',
      body: [
        'Não vendemos seus dados pessoais. Compartilhamos dados apenas com prestadores de serviço que viabilizam o Jogo, sob obrigações de confidencialidade e segurança:',
        { list: [
          'Supabase: autenticação, banco de dados e comunicação em tempo real.',
          'Google: autenticação, quando você escolhe entrar com sua conta Google.',
          'Provedores de hospedagem e de servidores de partidas online: entrega do Jogo e processamento das partidas.',
        ] },
        'Também poderemos divulgar dados quando exigido por lei, ordem judicial ou para proteger direitos, a segurança e a integridade do Jogo e de seus usuários.',
      ],
    },
    {
      id: 'internacional', title: '6. Transferência internacional',
      body: ['Alguns prestadores podem armazenar ou processar dados fora do Brasil. Nesses casos, adotamos medidas para que a transferência observe a LGPD, incluindo a contratação de provedores que ofereçam garantias adequadas de proteção.'],
    },
    {
      id: 'armazenamento', title: '7. Armazenamento local, cookies e tecnologias semelhantes',
      body: [
        'O Jogo usa o armazenamento do navegador (como localStorage e cache do aplicativo) para guardar o progresso de convidados, preferências, sessão de login e arquivos que permitem o funcionamento rápido e offline do aplicativo. Esses dados são essenciais para o funcionamento e não são usados para rastreamento publicitário.',
        'Você pode limpar esses dados nas configurações do navegador, ciente de que o progresso de convidado não sincronizado pode ser perdido.',
      ],
    },
    {
      id: 'retencao', title: '8. Por quanto tempo guardamos os dados',
      body: [
        'Mantemos os dados da conta enquanto ela estiver ativa. Após a exclusão da conta, eliminamos ou anonimizamos os dados pessoais, salvo quando a guarda for necessária para cumprir obrigação legal, resolver disputas ou prevenir fraudes. Registros técnicos de segurança são mantidos pelo período necessário a essas finalidades.',
        'O histórico de partidas ranqueadas pode permanecer de forma anonimizada para preservar a integridade do placar.',
      ],
    },
    {
      id: 'direitos', title: '9. Seus direitos',
      body: [
        'Nos termos do art. 18 da LGPD, você pode solicitar, a qualquer momento:',
        { list: [
          'confirmação da existência de tratamento e acesso aos seus dados;',
          'correção de dados incompletos, inexatos ou desatualizados;',
          'anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade;',
          'portabilidade dos dados, quando aplicável;',
          'eliminação dos dados tratados com base no seu consentimento e informação sobre com quem os compartilhamos;',
          'revogação do consentimento e oposição a tratamentos realizados com outra base legal, quando cabível.',
        ] },
        `Para exercer seus direitos, entre em contato ${CONTACT}. Podemos solicitar informações para confirmar sua identidade antes de atender ao pedido. Você também pode apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD).`,
      ],
    },
    {
      id: 'seguranca', title: '10. Segurança',
      body: ['Adotamos medidas técnicas e organizacionais razoáveis para proteger seus dados, como comunicação criptografada, controle de acesso por conta, regras de segurança no banco de dados e validação das operações no servidor. Nenhum sistema é totalmente imune a falhas; em caso de incidente que possa gerar risco relevante, comunicaremos você e a ANPD conforme a legislação.'],
    },
    {
      id: 'menores', title: '11. Crianças e adolescentes',
      body: ['O Jogo não é direcionado a crianças menores de 12 anos, e a criação de conta por pessoas menores de 18 anos depende de autorização e supervisão de pai, mãe ou responsável legal. Se identificarmos dados de criança coletados sem a devida autorização, tomaremos providências para eliminá-los.'],
    },
    {
      id: 'alteracoes', title: '12. Alterações desta Política',
      body: ['Podemos atualizar esta Política para refletir mudanças no Jogo ou na legislação. A versão vigente sempre indicará a data da última atualização. Mudanças relevantes poderão exigir um novo aceite.'],
    },
  ],
};

export const TERMS_OF_USE: LegalDocument = {
  id: 'terms',
  title: 'Termos e Condições de Uso',
  short: 'Termos',
  intro: `Estes Termos regulam o uso do ${GAME_NAME} ("Jogo"). Ao criar uma conta, entrar com e-mail ou Google, ou usar o Jogo, você declara que leu e concorda com eles. Última atualização: ${LEGAL_UPDATED_LABEL}.`,
  sections: [
    {
      id: 'natureza', title: '1. Natureza do projeto',
      body: [
        'O Jogo é um projeto independente de fãs, sem fins lucrativos, feito para entretenimento. Não é um produto oficial, licenciado, patrocinado ou endossado pela Konami nem por qualquer detentor dos direitos de Yu-Gi-Oh!.',
        'Yu-Gi-Oh!, nomes de cartas, personagens e demais marcas e obras citadas pertencem a seus respectivos titulares e são utilizados apenas com finalidade de homenagem e referência.',
      ],
    },
    {
      id: 'elegibilidade', title: '2. Elegibilidade e conta',
      body: [
        'Para criar conta, você deve ter capacidade legal para aceitar estes Termos. Menores de 18 anos devem ter a autorização de pai, mãe ou responsável legal. O modo convidado pode ser usado sem conta.',
        { list: [
          'Você é responsável pela veracidade dos dados informados, pela guarda da sua senha e por toda atividade realizada na sua conta.',
          'Cada pessoa pode manter uma conta. É proibido vender, ceder ou compartilhar contas.',
          'Avise-nos imediatamente se suspeitar de uso não autorizado da sua conta.',
        ] },
      ],
    },
    {
      id: 'licenca', title: '3. Licença de uso',
      body: ['Concedemos a você uma licença pessoal, limitada, revogável, não exclusiva e intransferível para jogar o Jogo para fins de entretenimento. Você não pode copiar, modificar, descompilar, redistribuir ou explorar comercialmente o Jogo ou seu código, salvo nos limites de eventual licença de código aberto aplicável ao repositório.'],
    },
    {
      id: 'conduta', title: '4. Conduta esperada',
      body: [
        'Para manter o Jogo justo e seguro, é proibido:',
        { list: [
          'usar trapaças, automações, exploração de falhas, manipulação de resultados ou combinar partidas para alterar o ranqueado;',
          'tentar acessar contas, dados, servidores ou sistemas sem autorização, ou interferir em seu funcionamento;',
          'adotar nomes de perfil, mensagens ou condutas ofensivas, discriminatórias, ilegais ou que se passem por outra pessoa;',
          'assediar, ameaçar ou enviar pedidos de amizade e convites de duelo de forma abusiva ou repetitiva;',
          'usar o Jogo para finalidade ilícita ou que viole direitos de terceiros.',
        ] },
      ],
    },
    {
      id: 'itens', title: '5. Progresso, cartas e itens virtuais',
      body: [
        'Cartas, Stars, elo, XP, estatísticas e demais itens do Jogo são elementos virtuais de entretenimento. Eles não possuem valor monetário, não são propriedade sua, não podem ser trocados por dinheiro e podem ser ajustados para corrigir falhas, equilibrar o Jogo ou combater abusos.',
        'O Jogo não vende moedas ou itens virtuais por dinheiro real. Caso isso venha a mudar, estes Termos serão atualizados e o novo aceite poderá ser solicitado.',
      ],
    },
    {
      id: 'social', title: '6. Funções sociais e partidas online',
      body: ['Ao usar amigos, convites e partidas online, você concorda que seu nome de exibição, retrato, ID público e estatísticas sejam visíveis a outros jogadores, conforme a Política de Privacidade. Partidas podem ser encerradas por falhas de conexão, manutenção ou ações de moderação; não garantimos a conclusão ou o resultado de nenhuma partida.'],
    },
    {
      id: 'moderacao', title: '7. Moderação, suspensão e encerramento',
      body: [
        'Podemos advertir, restringir funções, suspender ou encerrar contas que violem estes Termos, além de reverter resultados e progressos obtidos de forma indevida. Você pode parar de usar o Jogo e solicitar a exclusão da sua conta a qualquer momento, nos termos da Política de Privacidade.',
      ],
    },
    {
      id: 'disponibilidade', title: '8. Disponibilidade e isenção de garantias',
      body: ['O Jogo é oferecido "no estado em que se encontra". Empenhamo-nos em mantê-lo estável, mas não garantimos funcionamento ininterrupto, ausência de erros ou preservação permanente de dados. Recomendamos manter sua conta sincronizada para reduzir o risco de perda de progresso.'],
    },
    {
      id: 'responsabilidade', title: '9. Limitação de responsabilidade',
      body: ['Na máxima extensão permitida pela lei, não nos responsabilizamos por danos indiretos, lucros cessantes ou perdas decorrentes do uso ou da impossibilidade de uso do Jogo, incluindo perda de progresso virtual, salvo em caso de dolo ou culpa grave de nossa parte. Nada nestes Termos exclui direitos que a legislação de defesa do consumidor, quando aplicável, assegure a você.'],
    },
    {
      id: 'privacidade', title: '10. Privacidade',
      body: ['O tratamento de dados pessoais é descrito na Política de Privacidade, que integra estes Termos. Ao aceitar este documento, você declara estar ciente dela.'],
    },
    {
      id: 'alteracoes', title: '11. Alterações dos Termos',
      body: ['Podemos atualizar estes Termos a qualquer momento. A versão vigente indicará a data da última atualização. O uso continuado do Jogo após mudanças relevantes, ou o novo aceite quando solicitado, indica sua concordância com a versão atualizada.'],
    },
    {
      id: 'lei', title: '12. Lei aplicável e contato',
      body: [
        'Estes Termos são regidos pelas leis da República Federativa do Brasil. Fica eleito o foro do domicílio do usuário para dirimir controvérsias, quando ele for consumidor, e o foro da comarca do desenvolvedor nos demais casos.',
        `Dúvidas, solicitações e reclamações podem ser enviadas ${CONTACT}.`,
      ],
    },
  ],
};

export const LEGAL_DOCUMENTS = { privacy: PRIVACY_POLICY, terms: TERMS_OF_USE } as const;
export type LegalDocumentId = keyof typeof LEGAL_DOCUMENTS;
