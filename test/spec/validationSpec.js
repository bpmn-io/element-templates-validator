import { expect } from 'chai';

import { map, keys } from 'min-dash';

import { readFileSync } from 'node:fs';

import {
  getSchemaPackage,
  getSchemaVersion,
  validate,
  validateAll,
  getZeebeSchemaPackage,
  getZeebeSchemaVersion,
  validateZeebe,
  validateAllZeebe,
  getZeebeConfigurationSchemaPackage,
  getZeebeConfigurationSchemaVersion,
  validateZeebeConfiguration,
  validateAllZeebeConfiguration
} from '../../dist/index.js';

import createAjvInstance from '../../lib/helper/createAjvInstance.js';

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);


describe('Validator', function() {


  describe('#getSchemaPackage', function() {

    it('should return schema package', function() {

      // then
      expect(getSchemaPackage()).to.eql(
        require('@camunda/element-templates-json-schema/package.json').name);
    });
  });


  describe('#getSchemaVersion', function() {

    it('should return schema version', function() {

      // then
      expect(getSchemaVersion()).to.eql(
        require('@camunda/element-templates-json-schema/package.json').version);
    });
  });


  describe('#validate', function() {

    it('should validate', function() {

      // given
      const sample = require('../fixtures/rpa.json');

      // when
      const {
        errors,
        object,
        valid,
        warnings
      } = validate(sample);

      // then
      expect(valid).to.be.true;
      expect(object).to.eql(sample);
      expect(errors).not.to.exist;
      expect(warnings).not.to.exist;
    });


    it('should retrieve errors', function() {

      // given
      const sample = require('../fixtures/rpa-broken.json');

      // when
      const {
        errors,
        object,
        valid
      } = validate(sample);

      const normalizedErrors = normalizeErrors(errors);

      // then
      expect(valid).to.be.false;
      expect(object).to.eql(sample);

      expect(normalizedErrors).to.eql([
        { message: 'must be object', params: { type: 'object' } },
        { message: 'must be string', params: { type: 'string' } },
        { message: 'invalid item for "elementType", should contain namespaced property, example: "bpmn:Task"' },
        { message: 'missing elementType value' },
        { message: 'must match exactly one schema in oneOf',
          params: { passingSchemas: null } }
      ]);
    });


    it('should set data pointer', function() {

      // given
      const sample = require('../fixtures/rpa-broken.json');

      // when
      const {
        errors,
      } = validate(sample);

      const error = errors[0];

      // then
      expect(error.dataPointer).to.eql({
        value: { line: 0, column: 0, pos: 0 },
        valueEnd: { line: 181, column: 1, pos: 4900 }
      });
    });


    describe('string input', function() {

      it('should accept valid JSON string', function() {

        // given
        const sample = readFile('test/fixtures/unformatted.json');

        // when
        const {
          errors,
          object,
          valid
        } = validate(sample);

        // then
        expect(valid).to.be.true;
        expect(object).to.exist;
        expect(errors).to.not.exist;
      });


      it('should retrieve errors, and set data pointer according to the format', function() {

        // given
        const sample = readFile('test/fixtures/unformatted-with-errors.json');

        // when
        const {
          errors,
          valid
        } = validate(sample);

        // then
        expect(valid).to.be.false;
        expect(errors).to.exist;
        expect(errors[0].dataPointer).to.eql({
          'key': {
            'line': 12,
            'column': 8,
            'pos': 375
          },
          'keyEnd': {
            'line': 12,
            'column': 21,
            'pos': 388
          },
          'value': {
            'line': 12,
            'column': 23,
            'pos': 390
          },
          'valueEnd': {
            'line': 12,
            'column': 25,
            'pos': 392
          }
        });
      });


      it('should return an error for invalid JSON string', function() {

        // given
        const sample = '{ "foo": "bar" ';

        // when
        const {
          errors,
          object,
          valid
        } = validate(sample);

        // then
        expect(valid).to.be.false;
        expect(object).to.be.null;
        expect(errors).to.exist;
        expect(errors[0].message).to.eql('Unexpected end of JSON input');
      });
    });
  });


  describe('#validateAll', function() {

    it('should validate without errors', function() {

      // given
      const samples = require('../fixtures/multiple.json');

      // when
      const {
        valid,
        results
      } = validateAll(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate with errors', function() {

      // given
      const samples = require('../fixtures/multiple-errors.json');

      // when
      const {
        valid,
        results
      } = validateAll(samples);

      // then
      expect(valid).to.be.false;

      expect(results.map(r => r.valid)).to.eql([
        false, false, false, true, true, true, false, false
      ]);

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should provide all valid objects', function() {

      // given
      const samples = require('../fixtures/multiple-errors.json');

      // when
      const {
        results
      } = validateAll(samples);

      // then
      const validObjects = results.filter(r => r.valid).map(r => r.object);

      expect(validObjects).to.eql([
        samples[3],
        samples[4],
        samples[5]
      ]);
    });

  });


  describe('#getZeebeSchemaPackage', function() {

    it('should return schema package', function() {

      // then
      expect(getZeebeSchemaPackage()).to.eql(
        require('@camunda/zeebe-element-templates-json-schema/package.json').name);
    });
  });


  describe('#getZeebeSchemaVersion', function() {

    it('should return schema version', function() {

      // then
      expect(getZeebeSchemaVersion()).to.eql(
        require('@camunda/zeebe-element-templates-json-schema/package.json').version);
    });
  });


  describe('#validateZeebe', function() {

    it('should validate', function() {

      // given
      const sample = require('../fixtures/rest-connector.json');

      // when
      const {
        errors,
        object,
        valid
      } = validateZeebe(sample);

      // then
      expect(valid).to.be.true;
      expect(object).to.eql(sample);
      expect(errors).not.to.exist;
    });


    it('should validate element template with Configuration property and embedded configurationTemplates', function() {

      // given
      const sample = require('../fixtures/configuration-property.json');

      // when
      const {
        errors,
        object,
        valid
      } = validateZeebe(sample);

      // then
      expect(valid).to.be.true;
      expect(object).to.eql(sample);
      expect(errors).not.to.exist;
    });


    it('should retrieve errors', function() {

      // given
      const sample = require('../fixtures/rest-connector-broken.json');

      // when
      const {
        errors,
        object,
        valid
      } = validateZeebe(sample);

      const normalizedErrors = normalizeErrors(errors);

      // then
      expect(valid).to.be.false;
      expect(object).to.eql(sample);

      expect(normalizedErrors).to.eql([
        {
          message: 'invalid item for "elementType", should contain namespaced property, example: "bpmn:Task"'
        },
        {
          message: 'must provide choices=[] with "Dropdown" type'
        },
        {
          message: 'invalid property.binding type "zeebe:taskDefinition:foo"; must be any of { property, zeebe:taskDefinition:type, zeebe:input, zeebe:output, zeebe:property, zeebe:taskHeader, bpmn:Message#property, bpmn:Message#zeebe:subscription#property, zeebe:taskDefinition, zeebe:calledElement, zeebe:linkedResource, zeebe:userTask, zeebe:formDefinition, zeebe:calledDecision, zeebe:script, zeebe:assignmentDefinition, zeebe:priorityDefinition, zeebe:jobPriorityDefinition, zeebe:adHoc, zeebe:taskSchedule, zeebe:executionListener, zeebe:taskListener, bpmn:Signal#property, bpmn:TimerEventDefinition#property }'
        },
        {
          message: 'property.binding "zeebe:taskHeader" requires key'
        },
        {
          message: 'must be string',
          params: {
            type: 'string'
          }
        },
        {
          message: 'feel is only supported for "String", "Text", "Number" and "Boolean" type'
        },
        {
          message: 'must be equal to one of the allowed values',
          params: {
            allowedValues: [
              'optional',
              'required'
            ]
          }
        },
        {
          message: 'must be equal to one of the allowed values',
          params: {
            allowedValues: [
              'optional',
              'required',
              'static'
            ]
          }
        },
        {
          message: 'optional is not allowed for truthy "notEmpty" constraint'
        },
        {
          message: 'property.binding "zeebe:property" requires name'
        },
        {
          message: 'Malformed icon source, must be a valid HTTP(s) or data URL'
        },
        {
          message: 'must be string',
          params: {
            type: 'string'
          }
        },
        { message: 'must be array', params: { type: 'array' } },
        {
          message: 'must match exactly one schema in oneOf',
          params: { passingSchemas: null }
        }
      ]);
    });


    it('should set data pointer', function() {

      // given
      const sample = require('../fixtures/rest-connector-broken.json');

      // when
      const {
        errors,
      } = validateZeebe(sample);

      const error = errors[2];

      // then
      expect(error.dataPointer).to.eql({
        key: { line: 12, column: 8, pos: 267 },
        keyEnd: { line: 12, column: 14, pos: 273 },
        value: { line: 12, column: 16, pos: 275 },
        valueEnd: { line: 12, column: 42, pos: 301 }
      });
    });


    describe('string input', function() {

      it('should accept valid JSON string', function() {

        // given
        const sample = readFile('test/fixtures/unformatted.json');

        // when
        const {
          errors,
          object,
          valid
        } = validateZeebe(sample);

        // then
        expect(valid).to.be.true;
        expect(object).to.exist;
        expect(errors).to.not.exist;
      });


      it('should retrieve errors, and set data pointer according to the format', function() {

        // given
        const sample = readFile('test/fixtures/unformatted-with-errors.json');

        // when
        const {
          errors,
          valid
        } = validateZeebe(sample);

        // then
        expect(valid).to.be.false;
        expect(errors).to.exist;
        expect(errors[0].dataPointer).to.eql({
          'key': {
            'line': 12,
            'column': 8,
            'pos': 375
          },
          'keyEnd': {
            'line': 12,
            'column': 21,
            'pos': 388
          },
          'value': {
            'line': 12,
            'column': 23,
            'pos': 390
          },
          'valueEnd': {
            'line': 12,
            'column': 25,
            'pos': 392
          }
        });
      });


      it('should return an error for invalid JSON string', function() {

        // given
        const sample = '{ "foo": "bar" ';

        // when
        const {
          errors,
          object,
          valid
        } = validateZeebe(sample);

        // then
        expect(valid).to.be.false;
        expect(object).to.be.null;
        expect(errors).to.exist;
        expect(errors[0].message).to.eql('Unexpected end of JSON input');
      });
    });


    describe('warnings', function() {

      it('should return warnings for deprecated bindings', function() {

        // given
        const sample = readFile('test/fixtures/deprecated-binding.json');

        // when
        const {
          valid,
          errors,
          warnings
        } = validateZeebe(sample);

        // then
        expect(valid).to.be.true;
        expect(errors).not.to.exist;
        expect(warnings).to.be.an('array').with.length(1);

        expect(warnings[0]).to.include({
          keyword: 'deprecated',
          instancePath: '/properties/0/binding',
          message: 'Value is deprecated'
        });

        expect(warnings[0].dataPointer).to.deep.include({
          key: { line: 12, column: 6, pos: 395 },
          value: { line: 12, column: 17, pos: 406 }
        });
      });


      it('should return warning for non-editable property with feel: optional', function() {

        // given
        const sample = readFile('test/fixtures/editable-false-feel-optional.json');

        // when
        const {
          valid,
          errors,
          warnings
        } = validateZeebe(sample);

        // then
        expect(valid).to.be.true;
        expect(errors).not.to.exist;
        expect(warnings).to.be.an('array').with.length(1);

        expect(warnings[0]).to.include({
          keyword: 'deprecated',
          message: "Using 'feel: optional' with 'editable: false' is invalid"
        });
      });


      it('should return warning for deprecated optional field with zeebe:input', function() {

        // given
        const sample = readFile('test/fixtures/optional-zeebe-input-deprecated.json');

        // when
        const {
          valid,
          errors,
          warnings
        } = validateZeebe(sample);

        // then
        expect(valid).to.be.true;
        expect(errors).not.to.exist;
        expect(warnings).to.be.an('array').with.length(1);

        expect(warnings[0]).to.include({
          keyword: 'deprecated',
          message: "'optional' with 'zeebe:input' binding is deprecated; an empty input mapping (resolved to 'null') should be used for Camunda 8.8+"
        });
      });


      it('should not return warning for optional field with other binding types', function() {

        // given
        const sample = readFile('test/fixtures/optional-zeebe-output.json');

        // when
        const {
          valid,
          warnings
        } = validateZeebe(sample);

        // then
        expect(valid).to.be.true;
        expect(warnings).not.to.exist;
      });


      it('should return both errors and warnings', function() {

        // given
        const sample = require('../fixtures/deprecated-binding-broken.json');

        // when
        const {
          valid,
          errors,
          warnings
        } = validateZeebe(sample);

        // then
        expect(valid).to.be.false;
        expect(errors).not.to.be.empty;
        expect(warnings).not.to.be.empty;

        // errors should not include deprecated keyword
        const deprecatedErrors = errors.filter(e => e.keyword === 'deprecated');
        expect(deprecatedErrors).to.have.length(0);
      });
    });
  });


  describe('#validateAllZeebe', function() {

    it('should validate without errors', function() {

      // given
      const samples = require('../fixtures/multiple-connectors.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate with errors', function() {

      // given
      const samples = require('../fixtures/multiple-connectors-errors.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;

      expect(results.map(r => r.valid)).to.eql([
        false, true, false, true, false, false
      ]);

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should provide all valid objects', function() {

      // given
      const samples = require('../fixtures/multiple-connectors-errors.json');

      // when
      const {
        results
      } = validateAllZeebe(samples);

      // then
      const validObjects = results.filter(r => r.valid).map(r => r.object);

      expect(validObjects).to.eql([
        samples[1],
        samples[3]
      ]);
    });


    it('should validate message templates', function() {

      // given
      const samples = require('../fixtures/message.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate message templates with errors', function() {

      // given
      const samples = require('../fixtures/message-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate signal templates', function() {

      // given
      const samples = require('../fixtures/signal.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate signal templates with errors', function() {

      // given
      const samples = require('../fixtures/signal-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate timer templates', function() {

      // given
      const samples = require('../fixtures/timer.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate timer templates with errors', function() {

      // given
      const samples = require('../fixtures/timer-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate zeebe:adHoc', function() {

      // given
      const samples = require('../fixtures/ad-hoc.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate zeebe:adHoc with errors', function() {

      // given
      const samples = require('../fixtures/ad-hoc-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate linked resource templates', function() {

      // given
      const samples = require('../fixtures/linked-resource.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate linked resource templates with errors', function() {

      // given
      const samples = require('../fixtures/linked-resource-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate form definition templates', function() {

      // given
      const samples = require('../fixtures/form-definition.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate form definition templates with errors', function() {

      // given
      const samples = require('../fixtures/form-definition-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate called element templates', function() {

      // given
      const samples = require('../fixtures/called-element.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate called element templates with errors', function() {

      // given
      const samples = require('../fixtures/called-element-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate called decision templates', function() {

      // given
      const samples = require('../fixtures/called-decision.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate called decision templates with errors', function() {

      // given
      const samples = require('../fixtures/called-decision-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate script task templates', function() {

      // given
      const samples = require('../fixtures/script-task.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate script task templates with errors', function() {

      // given
      const samples = require('../fixtures/script-task-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate script task templates with job worker', function() {

      // given
      const samples = require('../fixtures/script-task-job-worker.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate category', function() {

      // given
      const samples = require('../fixtures/category.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate category with errors', function() {

      // given
      const samples = require('../fixtures/category-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate assignmentDefinition templates', function() {

      // given
      const samples = require('../fixtures/assignment-definition.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate assignmentDefinition templates with errors', function() {

      // given
      const samples = require('../fixtures/assignment-definition-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate priorityDefinition templates', function() {

      // given
      const samples = require('../fixtures/priority-definition.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate priorityDefinition templates with errors', function() {

      // given
      const samples = require('../fixtures/priority-definition-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });

    it('should validate taskSchedule templates', function() {

      // given
      const samples = require('../fixtures/task-schedule.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate agentDefinition templates', function() {

      // given
      const samples = require('../fixtures/agent-definition.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);

      expect(results.every(r => r.valid)).to.be.true;

      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate agentDefinition templates with errors', function() {

      // given
      const samples = require('../fixtures/agent-definition-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate taskSchedule templates with errors', function() {

      // given
      const samples = require('../fixtures/task-schedule-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate conditional event templates', function() {

      // given
      const samples = require('../fixtures/conditional-event.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);
      expect(results.every(r => r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate conditional event templates with errors', function() {

      // given
      const samples = require('../fixtures/conditional-event-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate isEmpty condition templates', function() {

      // given
      const samples = require('../fixtures/condition-isEmpty.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);
      expect(results.every(r => r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate updatePaths templates', function() {

      // given
      const samples = require('../fixtures/update-paths.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);
      expect(results.every(r => r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);
    });


    it('should validate updatePaths templates with errors', function() {

      // given
      const samples = require('../fixtures/update-paths-broken.json');

      // when
      const {
        valid,
        results
      } = validateAllZeebe(samples);

      // then
      expect(valid).to.be.false;
      expect(results.every(r => !r.valid)).to.be.true;
      expect(results.map(r => r.object)).to.eql(samples);

      const messages = results.flatMap(r => r.errors.map(e => e.message));

      expect(messages).to.include('update path requires exactly one of beforeVersion or templateId');
      expect(messages).to.include('message is only allowed on migration paths');
    });


    describe('property', function() {

      it('should validate', function() {

        // given
        const samples = require('../fixtures/property.json');

        // when
        const {
          valid,
          results
        } = validateAllZeebe(samples);

        // then
        expect(valid).to.be.true;
        expect(results.length).to.eql(samples.length);

        expect(results.every(r => r.valid)).to.be.true;

        expect(results.map(r => r.object)).to.eql(samples);
      });


      it('should validate with errors', function() {

        // given
        const samples = require('../fixtures/property-broken.json');

        // when
        const {
          valid,
          results
        } = validateAllZeebe(samples);

        // then
        expect(valid).to.be.false;
        expect(results.every(r => !r.valid)).to.be.true;
        expect(results.map(r => r.object)).to.eql(samples);
      });
    });


    describe('warnings', function() {

      it('should return warnings per result for multiple templates', function() {

        // given
        const samples = require('../fixtures/multiple-deprecated.json');

        // when
        const {
          valid,
          results
        } = validateAllZeebe(samples);

        // then
        expect(valid).to.be.true;
        expect(results).to.have.length(3);

        // first template has deprecated binding
        const firstResult = results[0];
        expect(firstResult.valid).to.be.true;
        expect(firstResult.warnings).to.be.an('array').with.length(1);
        expect(firstResult.warnings[0]).to.include({
          keyword: 'deprecated',
          message: 'Value is deprecated',
          instancePath: '/properties/0/binding'
        });

        // second template has no deprecation
        const secondResult = results[1];
        expect(secondResult.valid).to.be.true;
        expect(secondResult.warnings).not.to.exist;

        // third template has feel:required with value without '='
        const thirdResult = results[2];
        expect(thirdResult.valid).to.be.true;
        expect(thirdResult.warnings).to.be.an('array').with.length(1);
        expect(thirdResult.warnings[0]).to.include({
          keyword: 'deprecated',
          message: 'Value is deprecated',
          instancePath: '/properties/0/value'
        });
      });


      it('should not leak warnings between validation calls', function() {

        // given
        const deprecated = require('../fixtures/deprecated-binding.json');
        const nonDeprecated = require('../fixtures/message.json');

        // when - validate deprecated first, then non-deprecated
        const {
          results
        } = validateAllZeebe([ deprecated, nonDeprecated[0] ]);

        // then
        expect(results[0].warnings).to.be.an('array').with.length(1);

        expect(results[1].warnings).not.to.exist;
      });


      it('should not leak warnings when non-deprecated is validated first', function() {

        // given
        const deprecated = require('../fixtures/deprecated-binding.json');
        const nonDeprecated = require('../fixtures/message.json');

        // when - validate non-deprecated first, then deprecated
        const {
          results
        } = validateAllZeebe([ nonDeprecated[0], deprecated ]);

        // then
        expect(results[0].warnings).not.to.exist;

        expect(results[1].warnings).to.be.an('array').with.length(1);
        expect(results[1].warnings[0]).to.include({
          keyword: 'deprecated',
          message: 'Value is deprecated'
        });
      });
    });
  });


  describe('#getZeebeConfigurationSchemaPackage', function() {

    it('should return schema package', function() {

      // then
      expect(getZeebeConfigurationSchemaPackage()).to.eql(
        require('@camunda/zeebe-configuration-templates-json-schema/package.json').name);
    });
  });


  describe('#getZeebeConfigurationSchemaVersion', function() {

    it('should return schema version', function() {

      // then
      expect(getZeebeConfigurationSchemaVersion()).to.eql(
        require('@camunda/zeebe-configuration-templates-json-schema/package.json').version);
    });
  });


  describe('#validateAllZeebeConfiguration', function() {

    it('should validate without errors', function() {

      // given
      const samples = [
        require('../fixtures/configuration-template.json'),
        require('../fixtures/configuration-template.json')
      ];

      // when
      const {
        valid,
        results
      } = validateAllZeebeConfiguration(samples);

      // then
      expect(valid).to.be.true;
      expect(results.length).to.eql(samples.length);
      expect(results.every(r => r.valid)).to.be.true;
    });


    it('should validate with errors', function() {

      // given
      const samples = [
        require('../fixtures/configuration-template.json'),
        require('../fixtures/configuration-template-broken.json')
      ];

      // when
      const {
        valid,
        results
      } = validateAllZeebeConfiguration(samples);

      // then
      expect(valid).to.be.false;
      expect(results.map(r => r.valid)).to.eql([ true, false ]);
    });
  });


  describe('#validateZeebeConfiguration', function() {

    it('should validate a configuration template', function() {

      // given
      const sample = require('../fixtures/configuration-template.json');

      // when
      const {
        errors,
        object,
        valid
      } = validateZeebeConfiguration(sample);

      // then
      expect(valid).to.be.true;
      expect(object).to.eql(sample);
      expect(errors).not.to.exist;
    });


    it('should retrieve errors for an invalid configuration template', function() {

      // given
      const sample = require('../fixtures/configuration-template-broken.json');

      // when
      const {
        errors,
        valid
      } = validateZeebeConfiguration(sample);

      const normalizedErrors = normalizeErrors(errors);

      // then
      expect(valid).to.be.false;

      expect(normalizedErrors).to.eql([
        {
          message: 'must be equal to constant',
          params: { allowedValue: 'property' }
        },
        {
          message: 'must be array',
          params: { type: 'array' }
        },
        {
          message: 'must match exactly one schema in oneOf',
          params: { passingSchemas: null }
        }
      ]);
    });
  });


  describe('deprecationWarning keyword', function() {

    const schema = {
      type: 'object',
      properties: {
        properties: {
          type: 'array',
          items: {
            type: 'object',
            if: {
              properties: { type: { const: 'Hidden' } },
              required: [ 'type' ],
              not: {
                anyOf: [
                  { required: [ 'value' ] },
                  { required: [ 'generatedValue' ] }
                ]
              }
            },
            then: {
              deprecated: true,
              deprecationWarning: 'Hidden property should specify either "value" or "generatedValue"'
            }
          }
        }
      }
    };


    it('should produce warning with custom message for Hidden property without value', function() {

      // given
      const ajv = createAjvInstance();
      const validate = ajv.compile(schema);

      const template = require('../fixtures/warning-message.json');

      // when
      validate(template);

      // then
      expect(validate.warnings).to.be.an('array').with.length(1);

      expect(validate.warnings[0]).to.include({
        keyword: 'deprecated',
        message: 'Hidden property should specify either "value" or "generatedValue"'
      });
    });


    it('should not produce warning for Hidden property with value', function() {

      // given
      const ajv = createAjvInstance();
      const validate = ajv.compile(schema);

      const template = require('../fixtures/warning-message-with-value.json');

      // when
      validate(template);

      // then
      expect(validate.warnings).not.to.exist;
    });


  });
});

// helper //////////////

function normalizeErrors(errors) {
  if (!errors) {
    return;
  }

  return map(errors, function(error) {

    let normalizedError = {
      message: error.message
    };

    // ignore raw errors generated by ajv (in case of custom errorMessage)
    const params = error.params;

    if (params) {

      if (params.rawErrors) {
        delete params.rawErrors;
      }

      if (keys(params).length) {
        normalizedError.params = params;
      }
    }

    return normalizedError;
  });
}

function readFile(path) {
  return readFileSync(path, 'utf-8');
}
