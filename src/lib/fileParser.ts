/**
 * File Parser Utility
 * Handles parsing of different file types (PDF, DOCX, PPTX, TXT)
 * Browser-compatible version
 */

export interface ParsedFile {
	content: string;
	metadata: {
		fileName: string;
		fileSize: number;
		mimeType: string;
		pageCount?: number;
		wordCount?: number;
	};
}

export class FileParser {
	/**
	 * Parse a file based on its type
	 */
	static async parseFile(file: File): Promise<ParsedFile> {
		const fileName = file.name.toLowerCase();
		const mimeType = file.type;

		try {
			// Strict policy: only .txt files are supported
			if (fileName.endsWith('.txt') || mimeType === 'text/plain') {
				return await this.parseTXT(file);
			}
			throw new Error('Only .txt files are supported');
		} catch (error) {
			console.error('File parsing error:', error);
			throw new Error(`Failed to parse file: ${error instanceof Error ? error.message : 'Unknown error'}`);
		}
	}

	/**
	 * Parse PDF file
	 */
	private static async parsePDF(_file: File): Promise<ParsedFile> {
		throw new Error('Only .txt files are supported');
	}

	/**
	 * Parse DOCX file
	 */
	private static async parseDOCX(_file: File): Promise<ParsedFile> {
		throw new Error('Only .txt files are supported');
	}

	/**
	 * Parse DOC file (legacy Word format)
	 */
	private static async parseDOC(_file: File): Promise<ParsedFile> {
		throw new Error('Only .txt files are supported');
	}

	/**
	 * Parse PPTX file
	 */
	private static async parsePPTX(_file: File): Promise<ParsedFile> {
		throw new Error('Only .txt files are supported');
	}

	/**
	 * Parse TXT file
	 */
	private static async parseTXT(file: File): Promise<ParsedFile> {
		const content = await file.text();
		
		return {
			content,
			metadata: {
				fileName: file.name,
				fileSize: file.size,
				mimeType: file.type,
				wordCount: this.estimateWordCount(content)
			}
		};
	}

	/**
	 * Estimate word count from text
	 */
	private static estimateWordCount(text: string): number {
		return text.trim().split(/\s+/).filter(word => word.length > 0).length;
	}

	/**
	 * Get supported file types
	 */
	static getSupportedTypes(): Array<{
		extension: string;
		mimeType: string;
		description: string;
	}> {
		return [
			{
				extension: '.txt',
				mimeType: 'text/plain',
				description: 'Text files'
			}
		];
	}

	/**
	 * Validate file type
	 */
	static isSupportedFile(file: File): boolean {
		const supportedTypes = this.getSupportedTypes();
		const fileName = file.name.toLowerCase();
		const mimeType = file.type;

		return supportedTypes.some(type => 
			fileName.endsWith(type.extension) || mimeType === type.mimeType
		);
	}

	/**
	 * Get file type description
	 */
	static getFileTypeDescription(file: File): string {
		const supportedTypes = this.getSupportedTypes();
		const fileName = file.name.toLowerCase();
		const mimeType = file.type;

		const type = supportedTypes.find(type => 
			fileName.endsWith(type.extension) || mimeType === type.mimeType
		);

		return type?.description || 'Unknown file type';
	}
}
