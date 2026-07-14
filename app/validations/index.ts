export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function validatePassword(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('Password deve contenere almeno 8 caratteri');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password deve contenere almeno una lettera maiuscola');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password deve contenere almeno una lettera minuscola');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password deve contenere almeno un numero');
  }
  if (!/[!@#$%^&*]/.test(password)) {
    errors.push('Password deve contenere almeno un carattere speciale (!@#$%^&*)');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateProductData(data: any): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!data.brand || data.brand.trim().length === 0) {
    errors.push('Brand obbligatorio');
  }

  if (!data.nome || data.nome.trim().length === 0) {
    errors.push('Nome prodotto obbligatorio');
  }

  if (!data.unita || data.unita.trim().length === 0) {
    errors.push('Unita di misura obbligatoria');
  }

  const quantita = Number.parseInt(data.quantita, 10);
  if (Number.isNaN(quantita) || quantita < 0) {
    errors.push('Quantita deve essere un numero non negativo');
  }

  const quantitaMinima = Number.parseInt(data.quantitaMinima, 10);
  if (Number.isNaN(quantitaMinima) || quantitaMinima < 0) {
    errors.push('Quantita minima deve essere un numero non negativo');
  }

  if (data.prezzoAcquisto !== undefined && data.prezzoAcquisto !== null && data.prezzoAcquisto !== '') {
    const prezzo = Number.parseFloat(data.prezzoAcquisto);
    if (Number.isNaN(prezzo) || prezzo < 0) {
      errors.push('Prezzo di acquisto non valido');
    }
  }

  if (data.prezzoVendita !== undefined && data.prezzoVendita !== null && data.prezzoVendita !== '') {
    const prezzo = Number.parseFloat(data.prezzoVendita);
    if (Number.isNaN(prezzo) || prezzo < 0) {
      errors.push('Prezzo di vendita non valido');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateOrderData(data: any): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!data.nomeAcquirente || data.nomeAcquirente.trim().length === 0) {
    errors.push('Nome acquirente obbligatorio');
  }

  if (!data.sitoVendita || data.sitoVendita.trim().length === 0) {
    errors.push('Sito di vendita obbligatorio');
  }

  if (
    data.sitoVendita === 'altro' &&
    (!data.altroSitoVendita || data.altroSitoVendita.trim().length === 0)
  ) {
    errors.push('Specificare il sito di vendita');
  }

  if (!data.dataVendita) {
    errors.push('Data vendita obbligatoria');
  } else {
    const date = new Date(data.dataVendita);
    if (Number.isNaN(date.getTime())) {
      errors.push('Data vendita non valida');
    }
  }

  if (!data.items || !Array.isArray(data.items) || data.items.length === 0) {
    errors.push('Almeno un prodotto obbligatorio');
  } else {
    data.items.forEach((item: any, index: number) => {
      if (!item.productId) {
        errors.push(`Prodotto mancante alla riga ${index + 1}`);
      }

      const quantita = Number.parseInt(item.quantita, 10);
      if (Number.isNaN(quantita) || quantita <= 0) {
        errors.push(`Quantita non valida per prodotto ${index + 1}`);
      }

      const prezzoVendita = Number.parseFloat(item.prezzoVendita);
      if (Number.isNaN(prezzoVendita) || prezzoVendita < 0) {
        errors.push(`Prezzo di vendita non valido per prodotto ${index + 1}`);
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function validateFile(
  file: File,
  allowedMimes: string[],
  maxSize: number
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!allowedMimes.includes(file.type)) {
    errors.push(`Tipo di file non consentito. Formati consentiti: ${allowedMimes.join(', ')}`);
  }

  if (file.size > maxSize) {
    errors.push(`File troppo grande. Massimo ${maxSize / 1024 / 1024}MB`);
  }

  if (!/^[\w\s\-.]+(\.[\w]+)?$/.test(file.name)) {
    errors.push('Nome file contiene caratteri non validi');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .substring(0, 255);
}
