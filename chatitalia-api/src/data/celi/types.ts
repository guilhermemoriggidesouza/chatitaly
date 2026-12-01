export type CeliReference = {
    level: string;
    exam: string;
    grammar: string[];
    vocabulary: string;
    tasks: string[];
    writingRubric?: string[];
    oralRubric: { dimension: string; levels: string[] }[];
    advanceBar: string;
};
