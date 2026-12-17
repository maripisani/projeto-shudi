// Artes de exemplo geradas por código, todas originais.
// Cada estilo tem uma função que desenha num canvas transparente de 512 x 512.
// "variacao" muda a semente, para o botão "outra referência" mostrar algo diferente.

const TINTA = '#141414';

function semente(n) {
  let s = (n * 9301 + 49297) % 233280 || 1;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function espelhar(ctx, desenhar) {
  ctx.save();
  desenhar();
  ctx.translate(512, 0);
  ctx.scale(-1, 1);
  desenhar();
  ctx.restore();
}

const ARTES = {
  tribal(ctx, r) {
    ctx.fillStyle = TINTA;
    const n = 3 + Math.floor(r() * 2);
    espelhar(ctx, () => {
      for (let i = 0; i < n; i++) {
        const y = 110 + i * (300 / n);
        const ab = 40 + r() * 50;
        ctx.beginPath();
        ctx.moveTo(256, y);
        ctx.bezierCurveTo(200, y - ab, 120, y - ab * 0.4, 60 + r() * 30, y + 10);
        ctx.bezierCurveTo(130, y + 10, 190, y + 25, 256, y + 55);
        ctx.closePath();
        ctx.fill();
      }
    });
    ctx.beginPath();
    ctx.moveTo(256, 60);
    ctx.lineTo(236, 260);
    ctx.lineTo(256, 470);
    ctx.lineTo(276, 260);
    ctx.closePath();
    ctx.fill();
  },

  cybertribal(ctx, r) {
    ctx.fillStyle = TINTA;
    const pontas = 4 + Math.floor(r() * 3);
    espelhar(ctx, () => {
      for (let i = 0; i < pontas; i++) {
        const y = 70 + i * (380 / pontas);
        const alcance = 120 + r() * 110;
        const curva = (r() - 0.5) * 120;
        ctx.beginPath();
        ctx.moveTo(250, y);
        ctx.quadraticCurveTo(256 - alcance * 0.5, y + curva, 256 - alcance, y - 30 + r() * 60);
        ctx.quadraticCurveTo(256 - alcance * 0.45, y + curva + 26, 250, y + 34);
        ctx.closePath();
        ctx.fill();
      }
    });
    ctx.beginPath();
    ctx.moveTo(256, 30);
    ctx.lineTo(240, 250);
    ctx.lineTo(256, 490);
    ctx.lineTo(272, 250);
    ctx.closePath();
    ctx.fill();
  },

  fineline(ctx, r) {
    ctx.strokeStyle = TINTA;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    // caule
    ctx.beginPath();
    ctx.moveTo(256, 470);
    ctx.bezierCurveTo(240, 380, 280, 300, 256, 200);
    ctx.stroke();
    // folhas
    for (let i = 0; i < 4; i++) {
      const y = 430 - i * 60;
      const lado = i % 2 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(256, y);
      ctx.quadraticCurveTo(256 + lado * 70, y - 40, 256 + lado * 90, y - 10);
      ctx.quadraticCurveTo(256 + lado * 50, y + 10, 256, y);
      ctx.stroke();
    }
    // flor
    const petalas = 5 + Math.floor(r() * 3);
    for (let i = 0; i < petalas; i++) {
      const a = (i / petalas) * Math.PI * 2;
      ctx.save();
      ctx.translate(256, 160);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-30, -40, -20, -90, 0, -100);
      ctx.bezierCurveTo(20, -90, 30, -40, 0, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(256, 160, 10, 0, Math.PI * 2);
    ctx.stroke();
  },

  tradicional(ctx, r) {
    const cores = ['#c8261e', '#1f6f3f', '#e0a82e', '#1d4f8f'];
    const cor = cores[Math.floor(r() * cores.length)];
    // coração
    ctx.beginPath();
    ctx.moveTo(256, 420);
    ctx.bezierCurveTo(90, 300, 80, 140, 190, 130);
    ctx.bezierCurveTo(230, 128, 250, 160, 256, 180);
    ctx.bezierCurveTo(262, 160, 282, 128, 322, 130);
    ctx.bezierCurveTo(432, 140, 422, 300, 256, 420);
    ctx.closePath();
    ctx.fillStyle = cor;
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
    // brilho
    ctx.beginPath();
    ctx.ellipse(190, 200, 22, 40, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3d6';
    ctx.fill();
    // faixa
    ctx.beginPath();
    ctx.moveTo(70, 270);
    ctx.lineTo(442, 270);
    ctx.lineTo(420, 300);
    ctx.lineTo(442, 330);
    ctx.lineTo(70, 330);
    ctx.lineTo(92, 300);
    ctx.closePath();
    ctx.fillStyle = '#f4e7c4';
    ctx.fill();
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.fillStyle = TINTA;
    for (let i = 0; i < 5; i++) ctx.fillRect(140 + i * 50, 292, 26, 16);
    // estrelas
    ctx.fillStyle = '#e0a82e';
    for (let i = 0; i < 3; i++) estrela(ctx, 60 + r() * 390, 50 + r() * 60, 18, 5);
  },

  neotradicional(ctx, r) {
    const paletas = [
      ['#6b3fa0', '#2f8f83', '#e8b04b'],
      ['#a8324a', '#355c7d', '#f2c14e'],
    ];
    const p = paletas[Math.floor(r() * paletas.length)];
    // moldura
    ctx.lineWidth = 12;
    ctx.strokeStyle = TINTA;
    ctx.beginPath();
    ctx.arc(256, 256, 190, 0, Math.PI * 2);
    ctx.fillStyle = p[1];
    ctx.fill();
    ctx.stroke();
    // lua
    ctx.beginPath();
    ctx.arc(256, 240, 120, 0, Math.PI * 2);
    ctx.fillStyle = p[2];
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(300, 210, 110, 0, Math.PI * 2);
    ctx.fillStyle = p[1];
    ctx.fill();
    // flores na base
    for (let i = 0; i < 3; i++) {
      const x = 170 + i * 86;
      const y = 400 - (i === 1 ? 20 : 0);
      for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((k / 6) * Math.PI * 2);
        ctx.beginPath();
        ctx.ellipse(0, -26, 16, 28, 0, 0, Math.PI * 2);
        ctx.fillStyle = p[0];
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fillStyle = p[2];
      ctx.fill();
      ctx.stroke();
    }
    // pontos ornamentais
    ctx.fillStyle = TINTA;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(256 + Math.cos(a) * 220, 256 + Math.sin(a) * 220, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  blackwork(ctx, r) {
    ctx.fillStyle = TINTA;
    // lua crescente
    ctx.beginPath();
    ctx.arc(256, 200, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(306 + r() * 20, 170, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    // faixas sólidas
    for (let i = 0; i < 3; i++) {
      const y = 360 + i * 44;
      ctx.fillRect(70 + i * 30, y, 372 - i * 60, 26);
    }
    // triângulos
    for (let i = 0; i < 7; i++) {
      const x = 80 + i * 58;
      ctx.beginPath();
      ctx.moveTo(x, 350);
      ctx.lineTo(x + 24, 310 - r() * 30);
      ctx.lineTo(x + 48, 350);
      ctx.fill();
    }
  },

  geometrico(ctx, r) {
    ctx.strokeStyle = TINTA;
    ctx.fillStyle = TINTA;
    ctx.lineWidth = 3;
    const camadas = 4 + Math.floor(r() * 2);
    for (let c = 1; c <= camadas; c++) {
      const raio = c * 42;
      const n = 6 + c * 2;
      ctx.beginPath();
      ctx.arc(256, 256, raio, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        ctx.save();
        ctx.translate(256, 256);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, -raio);
        ctx.quadraticCurveTo(14, -raio - 22, 0, -raio - 40);
        ctx.quadraticCurveTo(-14, -raio - 22, 0, -raio);
        ctx.stroke();
        // pontilhismo
        for (let k = 0; k < 6; k++) {
          ctx.beginPath();
          ctx.arc((r() - 0.5) * 10, -raio - 8 - k * 5, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    ctx.beginPath();
    ctx.arc(256, 256, 18, 0, Math.PI * 2);
    ctx.fill();
  },

  aquarela(ctx, r) {
    const cores = ['#4bb3c4', '#e86a92', '#f2b134', '#7b6cd9', '#59c27b'];
    for (let i = 0; i < 9; i++) {
      const x = 130 + r() * 250;
      const y = 120 + r() * 260;
      const raio = 60 + r() * 90;
      const g = ctx.createRadialGradient(x, y, 0, x, y, raio);
      const cor = cores[Math.floor(r() * cores.length)];
      g.addColorStop(0, cor + 'cc');
      g.addColorStop(1, cor + '00');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, raio, 0, Math.PI * 2);
      ctx.fill();
    }
    // traço solto de um pássaro
    ctx.strokeStyle = TINTA;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(150, 260);
    ctx.quadraticCurveTo(220, 190, 256, 250);
    ctx.quadraticCurveTo(300, 180, 370, 230);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 250);
    ctx.quadraticCurveTo(250, 300, 230, 330);
    ctx.stroke();
  },

  ornamental(ctx, r) {
    ctx.strokeStyle = TINTA;
    ctx.fillStyle = TINTA;
    ctx.lineWidth = 4;
    espelhar(ctx, () => {
      // arcos de renda
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(256 - i * 40, 90 + i * 10, 40, 0, Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(256 - i * 40, 132 + i * 10, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      // folhas laterais
      ctx.beginPath();
      ctx.moveTo(256, 200);
      ctx.bezierCurveTo(180, 210, 150, 280, 200, 330);
      ctx.bezierCurveTo(210, 280, 230, 250, 256, 240);
      ctx.stroke();
    });
    // pingente central
    ctx.beginPath();
    ctx.moveTo(256, 150);
    ctx.lineTo(256, 230);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 230);
    ctx.bezierCurveTo(200, 280, 220, 360, 256, 420);
    ctx.bezierCurveTo(292, 360, 312, 280, 256, 230);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 320, 22 + r() * 8, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(256, 440 + i * 16, 5 - i, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  minimalista(ctx, r) {
    ctx.strokeStyle = TINTA;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // montanhas
    const pico = 170 + r() * 50;
    ctx.beginPath();
    ctx.moveTo(110, 340);
    ctx.lineTo(210, pico);
    ctx.lineTo(260, 260);
    ctx.lineTo(310, 210);
    ctx.lineTo(400, 340);
    ctx.stroke();
    // sol
    ctx.beginPath();
    ctx.arc(330, 150, 26, 0, Math.PI * 2);
    ctx.stroke();
    // linha do chão
    ctx.beginPath();
    ctx.moveTo(150, 370);
    ctx.lineTo(360, 370);
    ctx.stroke();
  },
};

function estrela(ctx, x, y, raio, pontas) {
  ctx.beginPath();
  for (let i = 0; i < pontas * 2; i++) {
    const rr = i % 2 ? raio * 0.45 : raio;
    const a = (i / (pontas * 2)) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = TINTA;
  ctx.stroke();
}

// Desenha a arte do estilo num canvas (cria um se não for passado) e devolve o canvas.
export function desenharArte(estilo, variacao = 1, canvas) {
  const c = canvas || document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  (ARTES[estilo] || ARTES.minimalista)(ctx, semente(variacao * 7 + estilo.length));
  return c;
}

// Versão em imagem (para usar em <img>).
export function urlDaArte(estilo, variacao = 1) {
  return desenharArte(estilo, variacao).toDataURL('image/png');
}
