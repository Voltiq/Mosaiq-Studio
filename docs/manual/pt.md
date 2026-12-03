# Manual do Mosaiq Studio

O Mosaiq Studio guarda as suas listas de distribuição num só sítio: as pessoas da sua equipa, clube, turma ou clientela, reunidas em listas com nome. Daqui seguem para o Outlook, o Thunderbird e qualquer outra aplicação de correio, e lá mantêm-se atualizadas sozinhas. Este manual percorre primeiro a janela e depois o que faz com mais frequência.

## A janela

- **A barra à esquerda** muda entre as três páginas: **Listas**, **Todos os contactos** e **Aplicações de correio**. Em baixo estão as **Definições**. O botão no topo oculta os nomes das páginas para ganhar espaço.
- **Listas** mostra as suas listas à esquerda e a lista aberta à direita: o nome, a descrição, o campo para adicionar endereços e a tabela com todas as pessoas.
- **Todos os contactos** mostra cada pessoa uma vez, sejam quais forem as suas listas.
- **Aplicações de correio** liga o Outlook, o Thunderbird e outras aplicações de correio.
- **A barra em baixo** conta as listas e endereços, mostra quando as aplicações de correio foram atualizadas pela última vez e tem Anular e Refazer.

## Listas

Crie uma lista com `Ctrl+N` ou com o **+** por cima das listas e escreva o nome. Por baixo do nome pode anotar para que serve a lista. O círculo colorido ao lado do nome escolhe a cor da lista, que no Outlook passa também a ser a cor da sua categoria.

Com o botão direito numa lista (ou **…** no canto superior direito) pode mudar-lhe o nome, duplicá-la, juntá-la a outra, compará-la com outra, ver o histórico, verificar os endereços ou eliminá-la. Antes de eliminar há uma pergunta, e `Ctrl+Z` traz a lista de volta.

O botão com as setas por cima das listas ordena-as: pela ordem de criação, pelo nome, pelo tamanho ou pela última alteração.

## Adicionar endereços

Clique no campo por cima da tabela (`Ctrl+L`), escreva ou cole e prima `Enter`. Qualquer forma serve:

- `anna@firma.de, ben@firma.de` e listas separadas por `;` ou por linhas novas
- `Anna Schmidt <anna@firma.de>` e `"Müller, Ben" <ben@firma.de>`
- linhas inteiras copiadas do Excel, ou as linhas de endereços de um e-mail

Os nomes mantêm-se, os endereços que já estão na lista são ignorados e os que não podem estar certos ficam marcados a vermelho. Uma pessoa em várias listas é um só contacto: corrija o nome ou o endereço uma vez e muda em todo o lado.

## Importar

**Importar…** por baixo das listas (`Ctrl+I`), ou um ficheiro largado na janela, lê Excel (`.xlsx`, `.xls`, `.ods`), CSV, vCard, LDIF e ficheiros de texto. A janela de importação adivinha que coluna tem o endereço, o nome, a empresa e assim por diante; qualquer escolha pode ser mudada antes de importar. Os endereços vão para uma nova lista, para uma lista existente ou para uma lista por valor de uma coluna, por exemplo uma lista por departamento.

No mesmo menu pode trazer os grupos de contactos que já tem no **Outlook** ou as listas de correio do **Thunderbird**: assinale os grupos que quer e cada um torna-se uma lista.

## As pessoas e os seus dados

Clique no lápis no fim de uma linha (ou botão direito › **Detalhes…**) para ver e mudar o nome, o endereço, a empresa, o departamento, o telefone e as notas de uma pessoa. Com um duplo clique num nome ou endereço muda-o diretamente na tabela.

Quando as pessoas têm empresa ou departamento, a tabela mostra uma coluna **Empresa**. **Filtrar** por cima da tabela reduz a uma empresa ou departamento, e a pesquisa encontra nomes, endereços e todos os dados.

## Listas inteligentes

Uma lista inteligente enche-se sozinha. Crie uma com o botão ✦ por cima das listas e escolha:

- as listas de onde vêm as pessoas, e se devem estar em **qualquer uma** ou em **todas** (sem escolha, são todos),
- listas cujas pessoas ficam de fora,
- condições como *Empresa é Nordwind* ou *Domínio é gmx.de*.

Enquanto escolhe, vê quantas pessoas correspondem. A partir daí a lista inteligente acompanha cada alteração sozinha e vai para as suas aplicações de correio como qualquer outra lista. **Torná-la uma lista normal** no menu dela mantém as pessoas que tem agora.

## Escrever a uma lista

**Escrever e-mail** abre um novo e-mail na sua aplicação de correio com todas as pessoas da lista, em **Bcc** para que não se vejam (ou em **Para**; escolhe-se em **Definições › Escrever e-mails**). `Ctrl+Enter` faz o mesmo. A seta ao lado do botão oferece as duas opções, e **Copiar todos os endereços** (`Ctrl+Shift+C`) põe-nos na área de transferência para os colar onde quiser. Selecione primeiro linhas para escrever só a essas pessoas.

## Subscrições canceladas

Quando alguém pedir para sair das suas listas, clique nessa pessoa com o botão direito e escolha **Cancelar subscrição de todas as listas**. Sai de todas as listas e fica de fora sempre que for escrita, colada ou importada de novo. **Todos os contactos › Subscrições canceladas** mostra todos, aceita domínios inteiros como `@example.com` e permite voltar a admitir alguém.

## Anular, histórico e cópias de segurança

Cada alteração pode ser anulada com `Ctrl+Z` e refeita com `Ctrl+Y`, também com as setas no canto inferior direito.

Cada lista tem um **histórico**: quem entrou, quem saiu, quando e com que ação. **Voltar ao que era antes** repõe a lista como estava antes de uma alteração, mesmo com pessoas que entretanto saíram de todas as listas.

As suas listas são guardadas a cada alteração. A versão anterior e uma cópia por dia durante duas semanas ficam como cópias de segurança na pasta indicada em **Definições › Listas e endereços**.

## Verificar endereços

**Verificar** por cima da tabela revê os endereços da lista (em **Todos os contactos**, todos):

- endereços que não podem estar certos,
- domínios que parecem mal escritos, como `gmial.com`, com a correção a um clique,
- se escolher **Consultar**, domínios que não existem ou não recebem correio. Só são perguntados os nomes dos domínios, ao servidor de nomes da sua rede.

## Outlook

Ative o **Outlook** em **Aplicações de correio**. Cada lista torna-se um grupo de contactos e cada pessoa um contacto, numa pasta de contactos chamada *Mosaiq Studio*. Poucos segundos depois de cada alteração, o Outlook é atualizado. Escreva o nome de uma lista em **Para** e o Outlook preenche todos.

- **Conta** escolhe a caixa de correio ou o ficheiro de dados para onde vão as listas. O novo Outlook só sugere uma lista quando escreve a partir da conta onde ela está: com **Todas as contas**, as listas vão para todas as contas configuradas e estão lá seja qual for a conta de onde escreve.
- **Colocar as listas** escolhe entre uma pasta própria, grupos em Contactos com as pessoas em *Mosaiq Studio*, ou tudo em Contactos. Para o novo Outlook, o Outlook na Web e o Teams, escolha uma das duas últimas: só usam listas de contactos da pasta Contactos principal.
- **Categorias nas cores das listas** dá a cada grupo e às suas pessoas uma categoria com o nome da lista.

Isto funciona com o Outlook clássico. Com uma caixa de correio Exchange ou Microsoft 365, o novo Outlook e o Outlook na Web mostram os mesmos grupos. O Outlook pode perguntar uma vez se o Mosaiq Studio pode aceder: escolha *Permitir*.

## Thunderbird

Ative o **Thunderbird** e assinale os perfis. O Mosaiq Studio adiciona um livro de endereços chamado *Mosaiq Studio* com uma lista de correio por lista. É só de leitura no Thunderbird, pelo que as listas só se editam aqui. O Thunderbird lê-o ao arrancar: alterações feitas enquanto está aberto aparecem no próximo arranque.

## Livro de endereços em direto

O **livro de endereços em direto** (CardDAV) partilha as suas listas com as aplicações de correio deste computador compatíveis com CardDAV, como o Thunderbird, o eM Client, o Evolution ou o Outlook com o suplemento CalDav Synchronizer. Ative-o e adicione-o uma vez na aplicação de correio com o endereço, o nome de utilizador e a palavra-passe do cartão. A partir daí a aplicação acompanha cada alteração sozinha.

O livro de endereços só está acessível a partir deste computador, pede a palavra-passe e é só de leitura. O Thunderbird mostra as pessoas mas não os grupos: ative **Também um livro de endereços por lista** para ver cada lista como um livro próprio.

## Qualquer outra aplicação de correio

**Exportar…** escreve as suas listas para qualquer outra aplicação:

| Formato | Para |
| --- | --- |
| Excel | Uma folha por lista |
| CSV | Qualquer folha de cálculo ou base de dados |
| CSV dos Contactos Google | Gmail: cada lista torna-se uma etiqueta |
| CSV do Outlook | O novo Outlook e o Outlook.com: cada lista torna-se uma categoria |
| vCard 3.0 / 4.0 | Apple Mail, iCloud, eM Client, Mailbird e outras, com grupos |
| LDIF | Thunderbird noutro computador, Evolution |

A página **Aplicações de correio** explica para cada aplicação onde importar o ficheiro.

## Definições

As **Definições** (`Ctrl+,`) têm uma pesquisa no canto superior esquerdo e estas secções:

- **Aspeto**: tema, cor de destaque, idioma, tamanho do conteúdo da janela, nomes das páginas e menos movimento.
- **Listas e endereços**: a ordem das listas, abrir a última lista, perguntar antes de eliminar, assinalar erros de escrita e onde as listas são guardadas.
- **Escrever e-mails**: Bcc ou Para, o separador dos endereços copiados e um assunto para os novos e-mails.
- **Aplicações de correio**: quanto esperar antes de sincronizar e se as sincronizações falhadas são avisadas.
- **Importação e exportação**: a data nos nomes dos ficheiros exportados.
- **Atualizações e ajuda**: novas versões, este manual, os atalhos de teclado e a reposição das definições.

## Atalhos de teclado

| Tecla | O que faz |
| --- | --- |
| `Ctrl+1` … `Ctrl+3` | Ir para Listas, Todos os contactos ou Aplicações de correio |
| `Ctrl+N` | Nova lista |
| `Ctrl+I` | Importar de um ficheiro |
| `Ctrl+L` | Adicionar endereços à lista aberta |
| `Ctrl+F` | Pesquisar na lista |
| `Ctrl+Shift+F` | Procurar uma lista |
| `Ctrl+Enter` | Escrever um e-mail à lista |
| `Ctrl+Shift+C` | Copiar todos os endereços |
| `F2` | Mudar o nome da lista |
| `Del` | Remover os endereços selecionados |
| `Ctrl+Z` / `Ctrl+Y` | Anular / refazer |
| `Ctrl+,` | Definições |
| `F1` | Este manual |

## Os seus dados

Tudo fica neste computador, na pasta indicada em **Definições › Listas e endereços**. Nada é enviado. O Mosaiq Studio só vai à internet para procurar atualizações e, quando lhe pede, para consultar os domínios dos endereços. As atualizações vêm das versões do projeto no GitHub e são assinadas, pelo que só se instalam as verdadeiras.
