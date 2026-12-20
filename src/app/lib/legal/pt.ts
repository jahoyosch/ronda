// Tradução para o português do Brasil. A versão em espanhol é a de referência.
// Pendiente de revisión por hablantes nativos antes de publicar.
import type { LegalSet } from './types';

const pt: LegalSet = {
  draft: 'Rascunho: faltam os dados do responsável. Não publicar ainda.',
  updated: 'Última atualização',
  back: 'Voltar à página inicial',
  other: { terms: 'Termos de uso', privacy: 'Política de privacidade' },
  terms: {
    title: 'Termos de uso',
    intro:
      'Estes termos explicam as regras para usar o Ronda, um serviço gratuito de quadros colaborativos. Ao criar um quadro ou escrever em um, você os aceita. Se não concordar, não use o serviço.',
    sections: [
      { h: 'Quem presta o serviço', body: ['O Ronda é prestado por {operator} ("nós"). Você pode nos escrever em {email}.'] },
      {
        h: 'O que é o Ronda',
        body: [
          'O Ronda permite criar quadros de notas em tempo real sem criar uma conta. Cada quadro é aberto com um link secreto. Quem tem o link pode entrar com a permissão que esse link dá (editar ou só ler), então trate-o como uma senha.',
          'O serviço é gratuito e não exibe anúncios. Podemos mudar, limitar ou deixar de oferecer funções, ou o serviço inteiro. Se decidirmos encerrá-lo, avisaremos neste site com pelo menos 30 dias de antecedência sempre que possível, para que você possa exportar seus quadros.'
        ]
      },
      {
        h: 'Idade mínima',
        body: [
          'Você deve ter pelo menos 14 anos, ou a idade mínima exigida pela lei do seu país se for maior, ou usar o Ronda com permissão e supervisão de mãe, pai ou responsável.',
          'Se você usar o Ronda com menores (por exemplo, em uma aula), é responsável por um uso adequado e por não pedir dados pessoais desnecessários, como nomes completos, contatos ou informações sensíveis.'
        ]
      },
      {
        h: 'Seu conteúdo',
        body: [
          'O que você escreve no Ronda é seu. Você nos dá apenas a permissão necessária para guardá-lo, copiá-lo tecnicamente e mostrá-lo às pessoas que têm o link do quadro, enquanto o quadro existir. Não usamos seu conteúdo para publicidade, não o vendemos e não o usamos para treinar modelos de inteligência artificial.',
          'Você é responsável pelo que publica e por ter o direito de publicá-lo. Recomendamos não escrever dados sensíveis (saúde, dados bancários, senhas, documentos de identidade) nem dados pessoais de outras pessoas sem permissão.'
        ]
      },
      {
        h: 'Usos proibidos',
        body: [
          'Você não pode usar o Ronda para:',
          [
            'publicar conteúdo ilegal, incluindo material de abuso sexual infantil, ameaças, assédio ou incitação ao ódio ou à violência;',
            'violar direitos autorais, marcas, privacidade ou outros direitos de terceiros;',
            'espalhar programas maliciosos, phishing, golpes ou spam;',
            'atacar, sobrecarregar, automatizar de forma abusiva ou tentar burlar os limites e a segurança do serviço;',
            'acessar quadros cujo link não foi dado a você.'
          ],
          'Podemos apagar quadros ou notas, ou bloquear o acesso, quando recebermos um aviso fundamentado ou detectarmos um uso contrário a estes termos ou à lei. Não revisamos os quadros de forma geral, porque são privados.'
        ]
      },
      {
        h: 'Denunciar conteúdo',
        body: [
          'Se você vir no Ronda conteúdo ilegal ou que viole seus direitos, escreva para {email} com o link do quadro (pode ser o de só leitura) e uma explicação. Vamos analisar o quanto antes e contar o que decidimos.'
        ]
      },
      {
        h: 'Conservação e exclusão',
        body: [
          'Quem cria um quadro pode apagá-lo quando quiser. Notas e quadros apagados ficam 30 dias na lixeira e depois são eliminados. Quadros sem atividade por 6 meses são apagados automaticamente. Exporte o que quiser guardar: não garantimos poder recuperar um quadro apagado.'
        ]
      },
      {
        h: 'Sem garantias',
        body: [
          'O Ronda é oferecido gratuitamente "no estado em que se encontra" e "conforme disponibilidade". Fazemos o possível para que funcione bem e com segurança, mas não garantimos que esteja sempre disponível, sem erros ou que nenhum conteúdo se perca. Não use o Ronda como único lugar para guardar informações importantes.'
        ]
      },
      {
        h: 'Responsabilidade',
        body: [
          'Na medida permitida pela lei, não respondemos por danos indiretos, lucros cessantes ou perda de dados decorrentes do uso do serviço, nem pelo conteúdo publicado por outras pessoas. Nada nestes termos limita seus direitos como consumidor nem nossa responsabilidade quando a lei não permite limitá-la.'
        ]
      },
      {
        h: 'Marca e código',
        body: [
          'O nome Ronda, seu logotipo e o design do serviço nos pertencem. Estes termos não dão direito de usá-los além do uso normal do serviço. Os modelos de retrospectiva são técnicas de uso comum e não pertencem a ninguém com exclusividade.'
        ]
      },
      {
        h: 'Mudanças e lei aplicável',
        body: [
          'Podemos atualizar estes termos. Publicaremos aqui a nova versão com a data e, se a mudança for importante, avisaremos na página inicial. Continuar usando o Ronda depois significa aceitar a nova versão.',
          'Estes termos são regidos pelas leis da {country}. Se você mora em outro país, as normas obrigatórias de defesa do consumidor do seu país também protegem você.'
        ]
      }
    ]
  },
  privacy: {
    title: 'Política de privacidade',
    intro:
      'O Ronda foi feito para precisar de muito poucos dados: sem contas, sem cookies, sem análise de uso e sem anúncios. Aqui explicamos quais dados são tratados, para quê, por quanto tempo e quais são seus direitos.',
    sections: [
      { h: 'Controlador', body: ['O controlador dos dados é {operator}, com endereço em {address} e telefone {phone}. Para qualquer assunto de privacidade, escreva para {email}.'] },
      {
        h: 'Quais dados tratamos',
        body: [
          [
            'Conteúdo dos quadros: título, colunas, notas, votos, ações e responsáveis, e o nome que você escolher mostrar (pode ser um apelido; o Ronda sugere um aleatório). Só quem tem o link do quadro pode vê-lo.',
            'Dados técnicos de conexão: seu endereço IP e dados do navegador chegam ao nosso provedor de infraestrutura quando o site carrega. Não guardamos seu IP nos quadros. Os registros técnicos do provedor são mantidos por alguns dias, no máximo 7, para corrigir erros e conter abusos.',
            'Dados guardados no seu navegador (armazenamento local, não cookies): a lista "Meus quadros" com os links, seu nome em cada quadro e o idioma. Ficam no seu dispositivo e você pode apagá-los pelo Ronda ou pelas configurações do navegador.',
            'Verificação anti-robôs: se estiver ativada, ao criar um quadro é usado o Cloudflare Turnstile, que analisa sinais técnicos do navegador para distinguir pessoas de programas automáticos.'
          ],
          'Não pedimos e-mail, telefone nem senha, e não usamos cookies, pixels, análise de uso nem ferramentas de publicidade.',
          'Contador público da página inicial: somamos quantos quadros, notas e votos são criados e quantos participantes diferentes entram, sem guardar texto, IP nem nada que identifique um quadro ou uma pessoa. Só os totais são mantidos.'
        ]
      },
      {
        h: 'Para quê e com qual base',
        body: [
          [
            'Prestar o serviço que você pede (guardar e sincronizar seu quadro): necessário para executar o serviço.',
            'Manter a segurança, evitar abusos e corrigir erros: legítimo interesse em que o serviço funcione e não seja usado de forma ilícita.',
            'Atender suas solicitações, denúncias e obrigações legais: obrigação legal e legítimo interesse.'
          ],
          'Não vendemos nem compartilhamos seus dados para publicidade, não criamos perfis e não tomamos decisões automatizadas sobre você.'
        ]
      },
      {
        h: 'Quem mais trata os dados',
        body: [
          'Usamos a Cloudflare, Inc. como operadora para hospedar o site e os quadros (Workers e Durable Objects) e, se ativada, para a verificação Turnstile. A Cloudflare pode tratar dados fora do seu país, inclusive nos Estados Unidos, com garantias como cláusulas contratuais padrão. Você pode ler a política dela em cloudflare.com/privacypolicy.',
          'Só entregaremos dados a autoridades quando uma lei ou ordem válida nos obrigar.'
        ]
      },
      {
        h: 'Por quanto tempo',
        body: [
          [
            'Quadros: até que quem os criou os apague, mais 30 dias na lixeira; ou 6 meses após a última atividade.',
            'Notas apagadas: 30 dias na lixeira.',
            'Registros técnicos do provedor: no máximo 7 dias.',
            'Dados no seu navegador: até você apagá-los.',
            'E-mails que você nos enviar: o tempo necessário para atendê-los e no máximo 2 anos.'
          ]
        ]
      },
      {
        h: 'Seus direitos',
        body: [
          'Você pode confirmar a existência de tratamento, acessar, corrigir, anonimizar ou eliminar seus dados, opor-se ao tratamento, pedir a portabilidade e revogar o consentimento quando aplicável.',
          'Como não há contas, não sabemos quais notas são suas sem o link do quadro. O jeito mais rápido é agir você mesmo: você pode editar ou apagar suas notas, quem facilita pode apagar o quadro inteiro e qualquer pessoa pode exportá-lo. Se precisar de ajuda, escreva para {email} com o link do quadro e o que deseja fazer.',
          'Respondemos consultas em até 10 dias úteis e reclamações em até 15 dias úteis. Se não estiver satisfeito, você pode reclamar à autoridade de proteção de dados do seu país: no Brasil, a ANPD; na Colômbia, a Superintendencia de Industria y Comercio; na União Europeia, a autoridade nacional.'
        ]
      },
      {
        h: 'Menores',
        body: [
          'O Ronda não é destinado a menores de 14 anos e não pedimos dados que os identifiquem. Se você acha que um menor nos deu dados pessoais, escreva para nós e vamos apagá-los.'
        ]
      },
      {
        h: 'Segurança',
        body: [
          'Tudo trafega criptografado por HTTPS. Os links usam chaves aleatórias de 128 bits que ficam na parte do endereço que não chega ao servidor nas requisições normais. Enquanto as notas estão ocultas, o servidor não envia o texto delas às outras pessoas. Mesmo assim, nenhum sistema é infalível: não escreva nada que você não queira que alguém com o link veja.'
        ]
      },
      {
        h: 'Residentes na Califórnia',
        body: [
          'Não vendemos nem compartilhamos informações pessoais conforme a definição da CCPA, nem as usamos para publicidade direcionada. Você pode exercer seus direitos de acesso e exclusão como explicado acima.'
        ]
      },
      {
        h: 'Mudanças',
        body: [
          'Se mudarmos esta política, publicaremos aqui a nova versão com a data. Se a mudança ampliar os dados que tratamos, avisaremos na página inicial antes de aplicá-la.'
        ]
      }
    ]
  }
};

export default pt;
