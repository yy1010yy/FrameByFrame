# ReportEntry.java

`ReportEntry` defines the common superclass for project, scene and shot report sections.

`appendToReport(out)` is an abstract method that takes a shared, non-null `StringBuilder`. The concrete record appends its section to that builder and returns no value. The caller controls the order of the sections and writes the finished text.
