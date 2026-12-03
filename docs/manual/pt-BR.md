# Manual do Mosaiq Studio

O Mosaiq Studio guarda suas listas de distribuição em um só lugar: as pessoas da sua equipe, clube, turma ou clientela, reunidas em listas com nome. Daqui elas vão para o Outlook, o Thunderbird e qualquer outro app de e-mail, e lá se mantêm atualizadas sozinhas. Este manual percorre primeiro a janela e depois o que você faz com mais frequência.

## A janela

- **A barra à esquerda** alterna entre as três páginas: **Listas**, **Todos os contatos** e **Apps de e-mail**. Embaixo ficam as **Configurações**. O botão no topo oculta os nomes das páginas para abrir espaço.
- **Listas** mostra suas listas à esquerda e a lista aberta à direita: nome, descrição, o campo para adicionar endereços e a tabela com todas as pessoas.
- **Todos os contatos** mostra cada pessoa uma vez, não importa em quais listas ela esteja.
- **Apps de e-mail** conecta o Outlook, o Thunderbird e outros apps de e-mail.
- **A barra de baixo** conta suas listas e endereços, mostra quando os apps de e-mail foram atualizados pela última vez e tem Desfazer e Refazer.

## Listas

Crie uma lista com `Ctrl+N` ou com o **+** acima das suas listas e digite o nome. Abaixo do nome você pode anotar para que serve a lista. O círculo colorido ao lado do nome escolhe a cor da lista, que também vira a cor da categoria dela no Outlook.

Clique com o botão direito em uma lista (ou em **…** no canto superior direito) para renomeá-la, duplicá-la, mesclá-la com outra, compará-la com outra, ver o histórico, verificar os endereços ou excluí-la. Antes de excluir há uma pergunta, e `Ctrl+Z` traz a lista de volta.

O botão com as setas acima das listas as ordena: pela ordem de criação, pelo nome, pelo tamanho ou pela última alteração.

## Adicionar endereços

Clique no campo acima da tabela (`Ctrl+L`), digite ou cole e pressione `Enter`. Qualquer forma funciona:

- `anna@firma.de, ben@firma.de` e listas separadas por `;` ou por novas linhas
- `Anna Schmidt <anna@firma.de>` e `"Müller, Ben" <ben@firma.de>`
- linhas inteiras copiadas do Excel, ou as linhas de endereços de um e-mail

Os nomes são mantidos, os endereços que já estão na lista são ignorados e os que não podem estar certos ficam marcados em vermelho. Uma pessoa em várias listas é um só contato: corrija o nome ou o endereço uma vez e ele muda em todos os lugares.

## Importar

**Importar…** abaixo das listas (`Ctrl+I`), ou um arquivo solto na janela, lê Excel (`.xlsx`, `.xls`, `.ods`), CSV, vCard, LDIF e arquivos de texto. A janela de importação adivinha qual coluna tem o endereço, o nome, a empresa e assim por diante; qualquer escolha pode ser mudada antes de importar. Os endereços vão para uma nova lista, para uma lista existente ou para uma lista por valor de uma coluna, por exemplo uma lista por departamento.

No mesmo menu você pode trazer os grupos de contatos que já tem no **Outlook** ou as listas de e-mail do **Thunderbird**: marque os grupos que quiser e cada um vira uma lista.

## As pessoas e seus dados

Clique no lápis no fim de uma linha (ou botão direito › **Detalhes…**) para ver e mudar o nome, o endereço, a empresa, o departamento, o telefone e as observações de uma pessoa. Com um clique duplo em um nome ou endereço você o muda direto na tabela.

Quando as pessoas têm empresa ou departamento, a tabela mostra uma coluna **Empresa**. **Filtrar** acima da tabela a reduz a uma empresa ou departamento, e a pesquisa encontra nomes, endereços e todos os dados.

## Listas inteligentes

Uma lista inteligente se preenche sozinha. Crie uma com o botão ✦ acima das suas listas e escolha:

- as listas de onde vêm as pessoas, e se elas precisam estar em **qualquer uma** ou em **todas** (sem escolha, são todos),
- listas cujas pessoas ficam de fora,
- condições como *Empresa é Nordwind* ou *Domínio é gmx.de*.

Enquanto você escolhe, vê quantas pessoas correspondem. Daí em diante a lista inteligente acompanha cada alteração sozinha e vai para seus apps de e-mail como qualquer outra lista. **Transformar em lista comum** no menu dela mantém as pessoas que ela tem agora.

## Escrever para uma lista

**Escrever e-mail** abre um novo e-mail no seu app de e-mail com todos da lista, em **Cco** para que não se vejam (ou em **Para**; escolha em **Configurações › Escrever e-mails**). `Ctrl+Enter` faz o mesmo. A seta ao lado do botão oferece as duas opções, e **Copiar todos os endereços** (`Ctrl+Shift+C`) os coloca na área de transferência para colar onde quiser. Selecione linhas antes para escrever só para elas.

## Inscrições canceladas

Quando alguém pedir para sair das suas listas, clique na pessoa com o botão direito e escolha **Cancelar inscrição de todas as listas**. Ela sai de todas as listas e fica de fora sempre que for digitada, colada ou importada de novo. **Todos os contatos › Inscrições canceladas** mostra todos, aceita domínios inteiros como `@example.com` e permite admitir alguém de novo.

## Desfazer, histórico e backups

Cada alteração pode ser desfeita com `Ctrl+Z` e refeita com `Ctrl+Y`, também pelas setas no canto inferior direito.

Cada lista guarda um **histórico**: quem entrou, quem saiu, quando e por qual ação. **Voltar ao que era antes** deixa a lista como estava antes de uma alteração, mesmo com pessoas que desde então saíram de todas as listas.

Suas listas são salvas a cada alteração. A versão anterior e uma cópia por dia durante duas semanas ficam como backup na pasta indicada em **Configurações › Listas e endereços**.

## Verificar endereços

**Verificar** acima da tabela revisa os endereços da lista (em **Todos os contatos**, todos):

- endereços que não podem estar certos,
- domínios que parecem digitados errado, como `gmial.com`, com a correção a um clique,
- se você escolher **Consultar**, domínios que não existem ou não recebem e-mail. Só os nomes dos domínios são consultados, pelo servidor de nomes da sua rede.

## Outlook

Ative o **Outlook** em **Apps de e-mail**. Cada lista vira um grupo de contatos e cada pessoa um contato, em uma pasta de contatos chamada *Mosaiq Studio*. Poucos segundos depois de cada alteração, o Outlook é atualizado. Digite o nome de uma lista em **Para** e o Outlook preenche todos.

- **Conta** escolhe a caixa de correio ou o arquivo de dados para onde vão as listas. O novo Outlook só sugere uma lista quando você escreve a partir da conta em que ela está: com **Todas as contas**, as listas vão para todas as contas configuradas e ficam disponíveis em qualquer conta que você usar para escrever.
- **Colocar as listas** escolhe entre uma pasta própria, grupos em Contatos com as pessoas em *Mosaiq Studio*, ou tudo em Contatos. Para o novo Outlook, o Outlook na Web e o Teams, escolha uma das duas últimas: eles só usam listas de contatos da pasta Contatos principal.
- **Categorias nas cores das listas** dá a cada grupo e às suas pessoas uma categoria com o nome da lista.

Isso funciona com o Outlook clássico. Com uma caixa de correio Exchange ou Microsoft 365, o novo Outlook e o Outlook na Web mostram os mesmos grupos. O Outlook pode perguntar uma vez se o Mosaiq Studio pode acessá-lo: escolha *Permitir*.

## Thunderbird

Ative o **Thunderbird** e marque os perfis. O Mosaiq Studio adiciona um catálogo de endereços chamado *Mosaiq Studio* com uma lista de e-mail por lista. Ele é somente leitura no Thunderbird, então suas listas só são editadas aqui. O Thunderbird o lê ao iniciar: alterações feitas enquanto ele está aberto aparecem na próxima inicialização.

## Catálogo de endereços ao vivo

O **catálogo de endereços ao vivo** (CardDAV) compartilha suas listas com os apps de e-mail deste computador compatíveis com CardDAV, como o Thunderbird, o eM Client, o Evolution ou o Outlook com o suplemento CalDav Synchronizer. Ative-o e adicione-o uma vez no app de e-mail com o endereço, o nome de usuário e a senha mostrados no cartão. Daí em diante o app acompanha cada alteração sozinho.

O catálogo só pode ser acessado deste computador, pede a senha e é somente leitura. O Thunderbird mostra as pessoas, mas não os grupos: ative **Também um catálogo de endereços por lista** para ver cada lista como um catálogo próprio.

## Qualquer outro app de e-mail

**Exportar…** grava suas listas para qualquer outro app:

| Formato | Para |
| --- | --- |
| Excel | Uma planilha por lista |
| CSV | Qualquer planilha ou banco de dados |
| CSV dos Contatos do Google | Gmail: cada lista vira um marcador |
| CSV do Outlook | O novo Outlook e o Outlook.com: cada lista vira uma categoria |
| vCard 3.0 / 4.0 | Apple Mail, iCloud, eM Client, Mailbird e outros, com grupos |
| LDIF | Thunderbird em outro computador, Evolution |

A página **Apps de e-mail** explica, para cada app, onde importar o arquivo.

## Configurações

As **Configurações** (`Ctrl+,`) têm uma pesquisa no canto superior esquerdo e estas seções:

- **Aparência**: tema, cor de destaque, idioma, tamanho do conteúdo da janela, nomes das páginas e menos movimento.
- **Listas e endereços**: a ordem das listas, abrir a última lista, perguntar antes de excluir, apontar erros de digitação e onde as listas são guardadas.
- **Escrever e-mails**: Cco ou Para, o separador dos endereços copiados e um assunto para os novos e-mails.
- **Apps de e-mail**: quanto esperar antes de sincronizar e se as sincronizações com falha são avisadas.
- **Importação e exportação**: a data nos nomes dos arquivos exportados.
- **Atualizações e ajuda**: novas versões, este manual, os atalhos de teclado e a redefinição das configurações.

## Atalhos de teclado

| Tecla | O que faz |
| --- | --- |
| `Ctrl+1` … `Ctrl+3` | Ir para Listas, Todos os contatos ou Apps de e-mail |
| `Ctrl+N` | Nova lista |
| `Ctrl+I` | Importar de um arquivo |
| `Ctrl+L` | Adicionar endereços à lista aberta |
| `Ctrl+F` | Pesquisar na lista |
| `Ctrl+Shift+F` | Encontrar uma lista |
| `Ctrl+Enter` | Escrever um e-mail para a lista |
| `Ctrl+Shift+C` | Copiar todos os endereços |
| `F2` | Renomear a lista |
| `Del` | Remover os endereços selecionados |
| `Ctrl+Z` / `Ctrl+Y` | Desfazer / refazer |
| `Ctrl+,` | Configurações |
| `F1` | Este manual |

## Seus dados

Tudo fica neste computador, na pasta indicada em **Configurações › Listas e endereços**. Nada é enviado. O Mosaiq Studio só acessa a internet para procurar atualizações e, quando você pede, para consultar os domínios dos endereços. As atualizações vêm dos lançamentos do projeto no GitHub e são assinadas, então só as verdadeiras são instaladas.
