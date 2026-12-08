//! JSON-lines differential testing adapter. Each line yields an independent
//! result envelope. The native desktop calls the same dispatch function.
use std::io::{self, BufRead, Write};
use automata_core::{dispatch,Request};
use serde_json::json;
fn main(){
    let stdin=io::stdin();let mut stdout=io::BufWriter::new(io::stdout().lock());
    for line in stdin.lock().lines(){
        let output=match line{
            Ok(line) if line.len()<=2_000_000=>match serde_json::from_str::<Request>(&line).map_err(|e|e.to_string()).and_then(dispatch){Ok(value)=>json!({"ok":true,"value":value}),Err(error)=>json!({"ok":false,"error":error})},
            Ok(_)=>json!({"ok":false,"error":"Request budget exceeded"}),
            Err(e)=>json!({"ok":false,"error":e.to_string()}),
        };
        if writeln!(stdout,"{}",output).and_then(|_|stdout.flush()).is_err(){break;}
    }
}
