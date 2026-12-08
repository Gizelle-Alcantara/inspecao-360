(function(root) {
  'use strict';
  const risk=(name,u,v,question,options,correct,feedback)=>({name,u,v,question,options,correct,feedback});
  const scenes=[
    {name:'Galpão logístico',file:'galpao',risks:[
      risk('Passagem obstruída',.321,.622,'Há caixas bloqueando a passagem. Qual conduta é adequada?',['Manter a passagem livre conforme o procedimento local.','Passar por cima das caixas.'],0,'Rotas de circulação precisam permanecer desobstruídas. Comunique e siga o procedimento local para remover o obstáculo.'),
      risk('Derramamento no piso',.493,.722,'Você vê um líquido desconhecido no piso. O que fazer?',['Limpar imediatamente com as mãos.','Afastar-se, sinalizar e comunicar ao responsável.'],1,'Evite contato com substâncias desconhecidas. A resposta deve seguir o procedimento local e ser feita por pessoas capacitadas.'),
      risk('Cabo danificado',.665,.749,'Um cabo apresenta dano aparente. O que fazer?',['Evitar contato e comunicar para avaliação autorizada.','Cobrir o dano com fita e continuar usando.'],0,'Não toque nem improvise reparos. Siga o procedimento da empresa para impedir o uso e acionar pessoal autorizado.')
    ]},
    {name:'Canteiro de obras',file:'obra',risks:[
      risk('Abertura desprotegida',.308,.709,'Há uma abertura desprotegida no piso. Qual a sua decisão?',['Afastar-se e comunicar para proteção da área.','Saltar sobre a abertura.'],0,'A abertura representa risco de queda. Mantenha distância e comunique para que a área receba proteção adequada.'),
      risk('Entulho na passagem',.489,.681,'O entulho está obstruindo a circulação. O que fazer?',['Correr para atravessar rapidamente.','Comunicar e solicitar a liberação segura da passagem.'],1,'Entulho na circulação aumenta o risco de tropeço e queda. A organização da área deve seguir o procedimento do local.'),
      risk('Escada instável',.669,.592,'A escada está apoiada sobre entulho. Como agir?',['Não utilizar e comunicar a condição insegura.','Subir enquanto alguém segura a base.'],0,'Não utilize uma escada com apoio instável. Solicite avaliação e preparação adequada do acesso antes da atividade.')
    ]},
    {name:'Oficina de manutenção',file:'oficina',risks:[
      risk('Máquina sem proteção',.32,.572,'O esmeril aparenta estar sem proteção. Como proceder?',['Usar apenas por alguns segundos.','Não operar e comunicar para avaliação autorizada.'],1,'Não opere equipamento com proteção ausente ou danificada. A avaliação e a liberação devem ser feitas por pessoal autorizado.'),
      risk('Óleo no piso',.523,.747,'Há uma poça de óleo na área de trabalho. Qual a conduta?',['Evitar a área, sinalizar e comunicar.','Continuar trabalhando normalmente.'],0,'A poça representa risco de escorregamento. Siga o procedimento local para sinalização e limpeza por pessoal preparado.'),
      risk('Extintor obstruído',.731,.487,'As caixas bloqueiam o acesso ao extintor. O que fazer?',['Deixar as caixas até uma emergência.','Comunicar e providenciar acesso livre com segurança.'],1,'O acesso aos equipamentos de emergência precisa permanecer livre. Comunique e siga o procedimento para desobstrução segura.')
    ]}
  ];
  if(typeof module==='object'&&module.exports)module.exports=scenes;else root.TrainingScenes=scenes;
})(typeof globalThis!=='undefined'?globalThis:this);
