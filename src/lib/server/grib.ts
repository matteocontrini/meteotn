export type GribMessage = {
	/** Identifier of the grid that the values belong to */
	gridId: string;
	category: number;
	parameter: number;
	getValue: (index: number) => number;
};

/** Split a GRIB2 file into messages */
export function* readMessages(file: Buffer): Generator<GribMessage> {
	for (let offset = 0; offset < file.length; ) {
		const length = Number(file.readBigUInt64BE(offset + 8));
		yield readMessage(file.subarray(offset, offset + length));
		offset += length;
	}
}

/** Read a GRIB2 message with an ICON grid. The values must have 16 bits and no compression. */
export function readMessage(message: Buffer): GribMessage {
	if (message.toString('latin1', 0, 4) !== 'GRIB') throw new Error('Not a GRIB file');

	const sections: Buffer[] = [];
	for (let offset = 16; message.toString('latin1', offset, offset + 4) !== '7777'; ) {
		const length = message.readUInt32BE(offset);
		if (length === 0) throw new Error('Invalid GRIB section');
		sections[message[offset + 4]] = message.subarray(offset, offset + length);
		offset += length;
	}

	const [, , , grid, product, packing, bitmap, data] = sections;
	const bits = packing[19];
	// With 0 bits, all the values are equal to the reference
	const isSupported =
		packing.readUInt16BE(9) === 0 && (bits === 16 || bits === 0) && bitmap[5] === 255;
	if (!isSupported) throw new Error('Unsupported GRIB format');

	const reference = packing.readFloatBE(11);
	const binaryScale = 2 ** readSigned(packing, 15);
	const decimalScale = 10 ** -readSigned(packing, 17);
	return {
		gridId: grid.toString('hex', grid.length - 16),
		category: product[9],
		parameter: product[10],
		getValue: (index) => {
			const packed = bits === 0 ? 0 : data.readUInt16BE(5 + index * 2);
			return (reference + packed * binaryScale) * decimalScale;
		}
	};
}

/** Read a 16-bit number whose first bit is the sign */
function readSigned(buffer: Buffer, offset: number): number {
	const value = buffer.readUInt16BE(offset);
	return value & 0x8000 ? -(value & 0x7fff) : value;
}
