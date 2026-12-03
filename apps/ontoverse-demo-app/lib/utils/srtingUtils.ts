import { GraphNodeType } from "@/model/GraphDataModel";

export const brakeStringIntoLines = (str:string,  output:string[]=[], maxLineLength:number=40, maxLines:number=3 ):string[] => {

  if ( str.length <= maxLineLength ) {
    output.push(str);
    return output;
  }

  const firstLineWithMaxLength = str.substring(0, maxLineLength+1);
  const resultLine = str.substring(0, firstLineWithMaxLength.lastIndexOf(' '));
  const remainingString = str.substring(resultLine.length + 1);

  output.push(resultLine)

  if (output.length < maxLines) {
    return brakeStringIntoLines(
      remainingString,
      output,
      maxLineLength,
      maxLines,
    );
  }

  if (remainingString.length > 2 ){
    output[maxLines-1] += '...';
  }

  return output
}

export const truncateItemAuthors = (authors:string[] | string, articleYear?:number | string):string => {
  const truncated = Array.isArray(authors) ? authors[0] : authors;
  if (!truncated) {
    return '';
  }

  return truncated + (!articleYear ? '' : ', ' + articleYear);
}

const COLUMNS_SCHEMA:{
  header:string,
  accessor: (props:{authors:string[], year:string, title:string, journal:string, doi:string}) => string,
}[] = [
  {
    header: 'Authors',
    accessor: ({authors}) => truncateItemAuthors(authors),
  },
  {
    header: 'Year',
    accessor: ({year}) => year || '--',
  },
  {
    header: 'Title',
    accessor: ({title}) => title || '--',
  },
  {
    header: 'Journal',
    accessor: ({journal}) => journal || '--',
  },
  {
    header: 'doi',
    accessor: ({doi}) => doi || '--',
  },
];

export const exportItemsToCSV = (items: GraphNodeType<unknown>[], filename:string) => {
  const csvRows:string[] = [COLUMNS_SCHEMA.map((colSchema) =>  colSchema.header).join(',')];

  for(var i = 0; i < items.length; i++){
      const year = items[i].year;
      const itemProps = { ...(items[i].props as Record<string, unknown>), year};
      const row = COLUMNS_SCHEMA.map((colSchema) => colSchema.accessor(itemProps as Parameters<typeof colSchema.accessor>[0]))

      csvRows.push(row.join(','));
  }

  downloadCSV(csvRows.join('\n'), filename);
}

function downloadCSV(csv:string, filename:string) {
  var csvFile;
  var downloadLink;

  if (window.Blob === undefined || window.URL === undefined || window.URL.createObjectURL === undefined) {
    alert('Your browser doesn\'t support Blobs');
    return;
  }

  csvFile = new Blob([csv], {type:'text/csv'});
  downloadLink = document.createElement('a');
  downloadLink.download = filename;
  downloadLink.href = window.URL.createObjectURL(csvFile);
  downloadLink.style.display = 'none';
  document.body.appendChild(downloadLink);
  downloadLink.click();
}

export const getGGScholarUrlByDoi = (doi:string) => {
  return `https://scholar.google.co.uk/scholar?q=\\${doi}&hl=en&as_sdt=0&as_vis=1&oi=scholart`;
}

export async function copyTextToClipboard(text:string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (err) {
    console.error('Could not copy text to clipboard: ', err);
  }
}
