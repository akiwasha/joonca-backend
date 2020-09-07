
declare module "assert" {
  export default function internal(value: any, message?: string | Error): asserts value;
}
